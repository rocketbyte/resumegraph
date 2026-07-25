/**
 * jsdom implements `File` without `Blob.arrayBuffer`, so any code that reads an
 * uploaded file — the intake panel's base64 encoding — fails in tests for a
 * reason that has nothing to do with the code under test. Fill the gap once,
 * here, rather than reshaping tests around a missing browser API.
 */
if (typeof Blob !== 'undefined' && !Blob.prototype.arrayBuffer) {
  Blob.prototype.arrayBuffer = function arrayBuffer(): Promise<ArrayBuffer> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as ArrayBuffer);
      reader.onerror = () => reject(reader.error);
      reader.readAsArrayBuffer(this);
    });
  };
}
