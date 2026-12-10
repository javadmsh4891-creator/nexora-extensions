(() => {
  "use strict";

  const DB_NAME = "iran-rtl-font-library";
  const DB_VERSION = 1;
  const STORE_NAME = "fonts";
  const MAX_ZIP_BYTES = 100 * 1024 * 1024;
  const MAX_TOTAL_UNCOMPRESSED = 120 * 1024 * 1024;
  const MAX_FONT_BYTES = 10 * 1024 * 1024;
  let dbPromise = null;

  function openDatabase() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          const store = db.createObjectStore(STORE_NAME, { keyPath: "id" });
          store.createIndex("name", "name", { unique: false });
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error || new Error("font_database_open_failed"));
      request.onblocked = () => reject(new Error("font_database_upgrade_blocked"));
    });
    return dbPromise;
  }

  function requestValue(request) {
    return new Promise((resolve, reject) => {
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error || new Error("font_database_request_failed"));
    });
  }

  function transactionDone(transaction) {
    return new Promise((resolve, reject) => {
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error || new Error("font_database_transaction_failed"));
      transaction.onabort = () => reject(transaction.error || new Error("font_database_transaction_aborted"));
    });
  }

  function cleanFamilyName(value, fallback) {
    let name = String(value || "").replace(/\0/g, "").replace(/\s+/g, " ").trim();
    // Some legacy Persian font files encode Latin family names with a space between every letter.
    if (/^(?:[A-Za-z]\s){3,}[A-Za-z]$/.test(name)) name = name.replace(/\s/g, "");
    if (!name || name.length > 100) name = fallback;
    return name;
  }

  function decodeUtf16Be(bytes, start, length) {
    let result = "";
    const end = Math.min(bytes.length, start + length);
    for (let i = start; i + 1 < end; i += 2) {
      result += String.fromCharCode((bytes[i] << 8) | bytes[i + 1]);
    }
    return result.replace(/\0/g, "").trim();
  }

  function readFontNames(bytes) {
    try {
      const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
      if (bytes.byteLength < 12) return {};
      const signature = view.getUint32(0, false);
      const accepted = [0x00010000, 0x4F54544F, 0x74727565, 0x74797031];
      if (!accepted.includes(signature)) return {};
      const tableCount = view.getUint16(4, false);
      let nameOffset = -1;
      let nameLength = 0;
      for (let i = 0; i < tableCount; i += 1) {
        const record = 12 + i * 16;
        if (record + 16 > bytes.byteLength) break;
        const tag = String.fromCharCode(bytes[record], bytes[record + 1], bytes[record + 2], bytes[record + 3]);
        if (tag === "name") {
          nameOffset = view.getUint32(record + 8, false);
          nameLength = view.getUint32(record + 12, false);
          break;
        }
      }
      if (nameOffset < 0 || nameOffset + nameLength > bytes.byteLength || nameLength < 6) return {};
      const format = view.getUint16(nameOffset, false);
      const count = view.getUint16(nameOffset + 2, false);
      const stringsOffset = view.getUint16(nameOffset + 4, false);
      let bestFamily = "";
      let bestSubfamily = "";
      let familyScore = -1;
      let subfamilyScore = -1;

      for (let i = 0; i < count; i += 1) {
        const record = nameOffset + 6 + i * 12;
        if (record + 12 > nameOffset + nameLength) break;
        const platform = view.getUint16(record, false);
        const language = view.getUint16(record + 4, false);
        const nameId = view.getUint16(record + 6, false);
        const length = view.getUint16(record + 8, false);
        const offset = view.getUint16(record + 10, false);
        const start = nameOffset + stringsOffset + offset;
        if (start + length > nameOffset + nameLength) continue;
        let value = "";
        if (platform === 0 || platform === 3) value = decodeUtf16Be(bytes, start, length);
        else if (platform === 1) value = new TextDecoder("windows-1252").decode(bytes.subarray(start, start + length)).trim();
        if (!value) continue;
        const score = (platform === 3 ? 10 : platform === 0 ? 8 : 0) + (language === 0x0409 ? 4 : 0);
        if (nameId === 16 || nameId === 1) {
          const adjusted = score + (nameId === 16 ? 20 : 0);
          if (adjusted > familyScore) { familyScore = adjusted; bestFamily = value; }
        }
        if (nameId === 17 || nameId === 2) {
          const adjusted = score + (nameId === 17 ? 20 : 0);
          if (adjusted > subfamilyScore) { subfamilyScore = adjusted; bestSubfamily = value; }
        }
      }
      return { family: bestFamily, subfamily: bestSubfamily, format };
    } catch (error) {
      return {};
    }
  }

  function getExtension(fileName) {
    return (String(fileName).match(/\.([^.]+)$/)?.[1] || "").toLowerCase();
  }

  function makeCssFamily(id) {
    return `IranRTL_Local_${String(id).replace(/[^a-f0-9]/gi, "").slice(0, 24)}`;
  }

  async function saveFont(fileName, bytes) {
    if (!(bytes instanceof Uint8Array)) bytes = new Uint8Array(bytes);
    if (!bytes.byteLength || bytes.byteLength > MAX_FONT_BYTES) throw new Error("font_file_size_invalid");
    const names = readFontNames(bytes);
    if (!names.family) throw new Error("font_file_invalid_or_unsupported");
    const digest = await crypto.subtle.digest("SHA-256", bytes);
    const id = [...new Uint8Array(digest)].map((value) => value.toString(16).padStart(2, "0")).join("");
    const fallback = String(fileName).split(/[\\/]/).pop().replace(/\.(ttf|otf)$/i, "").replace(/[_-]+/g, " ");
    const name = cleanFamilyName(names.family, fallback);
    const subfamily = cleanFamilyName(names.subfamily, "Regular");
    const blob = new Blob([bytes], { type: getExtension(fileName) === "otf" ? "font/otf" : "font/ttf" });
    const record = {
      id,
      name,
      subfamily,
      fileName: String(fileName).split(/[\\/]/).pop(),
      format: getExtension(fileName).toUpperCase(),
      size: bytes.byteLength,
      cssFamily: makeCssFamily(id),
      importedAt: Date.now(),
      blob
    };
    const db = await openDatabase();
    const tx = db.transaction(STORE_NAME, "readwrite");
    tx.objectStore(STORE_NAME).put(record);
    await transactionDone(tx);
    return publicRecord(record);
  }

  function publicRecord(record) {
    return {
      id: record.id,
      name: record.name,
      subfamily: record.subfamily,
      fileName: record.fileName,
      format: record.format,
      size: record.size,
      cssFamily: record.cssFamily,
      importedAt: record.importedAt
    };
  }

  async function listFonts() {
    const db = await openDatabase();
    const tx = db.transaction(STORE_NAME, "readonly");
    const result = await requestValue(tx.objectStore(STORE_NAME).getAll());
    await transactionDone(tx);
    return result.map(publicRecord).sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: "base" }));
  }

  async function getRecord(id) {
    const db = await openDatabase();
    const tx = db.transaction(STORE_NAME, "readonly");
    const result = await requestValue(tx.objectStore(STORE_NAME).get(id));
    await transactionDone(tx);
    return result || null;
  }

  async function removeFont(id) {
    const db = await openDatabase();
    const tx = db.transaction(STORE_NAME, "readwrite");
    tx.objectStore(STORE_NAME).delete(id);
    await transactionDone(tx);
    return true;
  }

  async function getFontData(id) {
    const record = await getRecord(id);
    if (!record || !record.blob) return null;
    const bytes = new Uint8Array(await record.blob.arrayBuffer());
    let binary = "";
    const chunk = 0x6000;
    for (let i = 0; i < bytes.length; i += chunk) {
      binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
    }
    return {
      id: record.id,
      name: record.name,
      cssFamily: record.cssFamily,
      data: btoa(binary)
    };
  }

  const loadedFontsByDocument = new WeakMap();

  async function loadFontIntoDocument(id) {
    if (typeof document === "undefined" || typeof FontFace === "undefined") return false;
    const record = await getRecord(id);
    if (!record || !record.blob) return false;
    const family = record.cssFamily;
    let loaded = loadedFontsByDocument.get(document);
    if (!loaded) {
      loaded = new Set();
      loadedFontsByDocument.set(document, loaded);
    }
    if (loaded.has(id)) return family;
    try {
      const face = new FontFace(family, await record.blob.arrayBuffer(), { weight: "100 900", style: "normal" });
      await face.load();
      document.fonts.add(face);
      loaded.add(id);
      return family;
    } catch (error) {
      return false;
    }
  }

  function decodeZipName(bytes, flags) {
    try {
      return new TextDecoder((flags & 0x0800) ? "utf-8" : "windows-1252").decode(bytes);
    } catch (error) {
      return new TextDecoder().decode(bytes);
    }
  }

  async function inflateRaw(bytes) {
    if (typeof DecompressionStream !== "function") throw new Error("zip_deflate_not_supported_update_chrome");
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
    return new Uint8Array(await new Response(stream).arrayBuffer());
  }

  function findEndOfCentralDirectory(view) {
    const start = Math.max(0, view.byteLength - 65557);
    for (let offset = view.byteLength - 22; offset >= start; offset -= 1) {
      if (view.getUint32(offset, true) === 0x06054B50) return offset;
    }
    return -1;
  }

  async function importZip(file, onProgress = () => {}) {
    if (!file || file.size > MAX_ZIP_BYTES) throw new Error("zip_file_too_large_or_missing");
    const buffer = await file.arrayBuffer();
    const view = new DataView(buffer);
    const eocd = findEndOfCentralDirectory(view);
    if (eocd < 0) throw new Error("zip_end_record_not_found");
    const diskNumber = view.getUint16(eocd + 4, true);
    const centralDisk = view.getUint16(eocd + 6, true);
    const totalEntries = view.getUint16(eocd + 10, true);
    const centralSize = view.getUint32(eocd + 12, true);
    const centralOffset = view.getUint32(eocd + 16, true);
    if (diskNumber !== 0 || centralDisk !== 0 || totalEntries === 0xFFFF || centralOffset === 0xFFFFFFFF) {
      throw new Error("multi_disk_or_zip64_not_supported");
    }
    if (totalEntries > 2500 || centralOffset + centralSize > buffer.byteLength) {
      throw new Error("zip_structure_invalid");
    }

    let offset = centralOffset;
    let added = 0;
    let skipped = 0;
    let uncompressedTotal = 0;
    const errors = [];
    let fontEntries = 0;
    const entries = [];

    for (let i = 0; i < totalEntries; i += 1) {
      if (offset + 46 > buffer.byteLength || view.getUint32(offset, true) !== 0x02014B50) break;
      const flags = view.getUint16(offset + 8, true);
      const method = view.getUint16(offset + 10, true);
      const compressedSize = view.getUint32(offset + 20, true);
      const uncompressedSize = view.getUint32(offset + 24, true);
      const nameLength = view.getUint16(offset + 28, true);
      const extraLength = view.getUint16(offset + 30, true);
      const commentLength = view.getUint16(offset + 32, true);
      const localOffset = view.getUint32(offset + 42, true);
      const nameStart = offset + 46;
      const fileName = decodeZipName(new Uint8Array(buffer, nameStart, nameLength), flags);
      offset = nameStart + nameLength + extraLength + commentLength;

      if (!/\.(ttf|otf)$/i.test(fileName) || fileName.endsWith("/")) continue;
      fontEntries += 1;
      if ((flags & 1) !== 0 || (method !== 0 && method !== 8) || uncompressedSize > MAX_FONT_BYTES) {
        skipped += 1;
        continue;
      }
      uncompressedTotal += uncompressedSize;
      if (uncompressedTotal > MAX_TOTAL_UNCOMPRESSED) throw new Error("zip_uncompressed_size_limit_exceeded");
      entries.push({ fileName, flags, method, compressedSize, uncompressedSize, localOffset });
    }

    if (!fontEntries) throw new Error("no_ttf_otf_fonts_found");
    if (entries.length > 1000) throw new Error("too_many_font_files");

    for (let i = 0; i < entries.length; i += 1) {
      const entry = entries[i];
      try {
        const local = entry.localOffset;
        if (local + 30 > buffer.byteLength || view.getUint32(local, true) !== 0x04034B50) {
          throw new Error("zip_local_header_invalid");
        }
        const localNameLength = view.getUint16(local + 26, true);
        const localExtraLength = view.getUint16(local + 28, true);
        const dataStart = local + 30 + localNameLength + localExtraLength;
        const dataEnd = dataStart + entry.compressedSize;
        if (dataEnd > buffer.byteLength) throw new Error("zip_entry_out_of_bounds");
        const compressed = new Uint8Array(buffer, dataStart, entry.compressedSize);
        const bytes = entry.method === 0 ? new Uint8Array(compressed) : await inflateRaw(compressed);
        if (bytes.byteLength !== entry.uncompressedSize) throw new Error("zip_entry_size_mismatch");
        await saveFont(entry.fileName, bytes);
        added += 1;
      } catch (error) {
        skipped += 1;
        if (errors.length < 8) errors.push(`${entry.fileName}: ${error.message}`);
      }
      onProgress({ done: i + 1, total: entries.length, current: entry.fileName, added, skipped });
    }

    return { added, skipped, errors, fontEntries };
  }

  async function importFiles(files, onProgress = () => {}) {
    const accepted = [...(files || [])].filter((file) => /\.(ttf|otf)$/i.test(file.name));
    if (!accepted.length) throw new Error("no_ttf_otf_files_selected");
    if (accepted.length > 1000) throw new Error("too_many_font_files");
    let added = 0;
    let skipped = 0;
    const errors = [];
    for (let i = 0; i < accepted.length; i += 1) {
      try {
        if (accepted[i].size > MAX_FONT_BYTES) throw new Error("font_file_too_large");
        await saveFont(accepted[i].webkitRelativePath || accepted[i].name, new Uint8Array(await accepted[i].arrayBuffer()));
        added += 1;
      } catch (error) {
        skipped += 1;
        if (errors.length < 8) errors.push(`${accepted[i].name}: ${error.message}`);
      }
      onProgress({ done: i + 1, total: accepted.length, current: accepted[i].name, added, skipped });
    }
    return { added, skipped, errors, fontEntries: accepted.length };
  }

  globalThis.IranRtlFonts = Object.freeze({
    importZip,
    importFiles,
    listFonts,
    getFontData,
    removeFont,
    loadFontIntoDocument,
    makeCssFamily
  });
})();
