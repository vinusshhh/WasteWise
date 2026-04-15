const { readWasteGuide } = require("./_lib/wasteSearch");

module.exports = function handler(_request, response) {
  response.status(200).json(readWasteGuide());
};
