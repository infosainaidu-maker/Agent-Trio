// Minimal ZIP writer (store method, no compression) — enough to package the project source.

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i += 1) {
    let c = i;
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(bytes) {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i += 1) c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function dosStamp(date) {
  const time = ((date.getHours() & 0x1f) << 11) | ((date.getMinutes() & 0x3f) << 5) | ((date.getSeconds() >> 1) & 0x1f);
  const day = (((date.getFullYear() - 1980) & 0x7f) << 9) | (((date.getMonth() + 1) & 0xf) << 5) | (date.getDate() & 0x1f);
  return { time, day };
}

function writer(size) {
  let buffer = new Uint8Array(size);
  let pos = 0;
  const ensure = (n) => {
    if (pos + n <= buffer.length) return;
    const next = new Uint8Array(Math.max(buffer.length * 2, pos + n));
    next.set(buffer.subarray(0, pos));
    buffer = next;
  };
  return {
    u16(value) {
      ensure(2);
      buffer[pos++] = value & 0xff;
      buffer[pos++] = (value >>> 8) & 0xff;
    },
    u32(value) {
      ensure(4);
      buffer[pos++] = value & 0xff;
      buffer[pos++] = (value >>> 8) & 0xff;
      buffer[pos++] = (value >>> 16) & 0xff;
      buffer[pos++] = (value >>> 24) & 0xff;
    },
    bytes(list) {
      ensure(list.length);
      buffer.set(list, pos);
      pos += list.length;
    },
    get length() {
      return pos;
    },
    result() {
      return buffer.subarray(0, pos);
    },
  };
}

export function createZipBlob(files, when = new Date()) {
  const encoder = new TextEncoder();
  const { time, day } = dosStamp(when);
  const local = writer(1 << 16);
  const central = writer(1 << 12);

  files.forEach((file) => {
    const name = encoder.encode(file.path);
    const data = encoder.encode(String(file.content ?? ""));
    const crc = crc32(data);
    const offset = local.length;

    local.u32(0x04034b50);
    local.u16(20);
    local.u16(0x0800);
    local.u16(0);
    local.u16(time);
    local.u16(day);
    local.u32(crc);
    local.u32(data.length);
    local.u32(data.length);
    local.u16(name.length);
    local.u16(0);
    local.bytes(name);
    local.bytes(data);

    central.u32(0x02014b50);
    central.u16(20);
    central.u16(20);
    central.u16(0x0800);
    central.u16(0);
    central.u16(time);
    central.u16(day);
    central.u32(crc);
    central.u32(data.length);
    central.u32(data.length);
    central.u16(name.length);
    central.u16(0);
    central.u16(0);
    central.u16(0);
    central.u16(0);
    central.u32(0);
    central.u32(offset);
    central.bytes(name);
  });

  const localBytes = local.result();
  const centralBytes = central.result();
  const end = new Uint8Array(22);
  const view = new DataView(end.buffer);
  view.setUint32(0, 0x06054b50, true);
  view.setUint16(8, files.length, true);
  view.setUint16(10, files.length, true);
  view.setUint32(12, centralBytes.length, true);
  view.setUint32(16, localBytes.length, true);

  return new Blob([localBytes, centralBytes, end], { type: "application/zip" });
}

export function downloadBlob(filename, blob) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}