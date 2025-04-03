/**
 * Converts a readable stream to a string.
 *
 * @param {stream.Readable} stream - The readable stream to convert to a string.
 * @returns {Promise<string>} A promise that resolves to the complete string content of the stream.
 * @throws {Error} If the stream emits an error event.
 */
const streamToString = (stream) => {
  return new Promise((resolve, reject) => {
    let data = "";
    stream.setEncoding("utf8");
    stream.on("data", (chunk) => {
      data += chunk;
    });
    stream.on("end", () => resolve(data));
    stream.on("error", (error) => reject(error));
  });
};

export default streamToString;
