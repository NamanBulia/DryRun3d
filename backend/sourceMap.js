"use strict";

function buildGeneratedToOriginalLineMap(
  generatedSource,
  embeddedSource,
  originalStartLine = 1,
  searchStart = 0,
) {
  const generatedText = String(generatedSource ?? "");
  const embeddedText = String(embeddedSource ?? "");

  if (!embeddedText) {
    throw new Error(
      "Cannot build a C++ source map without the original source block."
    );
  }

  if (
    !Number.isInteger(originalStartLine) ||
    originalStartLine < 1
  ) {
    throw new TypeError(
      "originalStartLine must be a positive integer."
    );
  }

  const embeddedOffset = generatedText.indexOf(
    embeddedText,
    searchStart
  );

  if (embeddedOffset < 0) {
    throw new Error(
      "The original C++ source block was not found in generated code."
    );
  }

  const generatedStartLine = generatedText
    .slice(0, embeddedOffset)
    .split(/\r\n|\n|\r/).length;

  const embeddedLines = embeddedText.split(/\r\n|\n|\r/);

  const generatedLineCount = generatedText
    .split(/\r\n|\n|\r/).length;

  const generatedToOriginal = new Array(
    generatedLineCount + 1
  ).fill(null);

  for (
    let index = 0;
    index < embeddedLines.length;
    index++
  ) {
    const generatedLine = generatedStartLine + index;

    if (generatedLine <= generatedLineCount) {
      generatedToOriginal[generatedLine] =
        originalStartLine + index;
    }
  }

  return generatedToOriginal;
}

function getOriginalLine(sourceMap, generatedLine) {
  if (
    !Array.isArray(sourceMap) ||
    !Number.isInteger(generatedLine)
  ) {
    return null;
  }

  const originalLine = sourceMap[generatedLine];

  return Number.isInteger(originalLine) && originalLine > 0
    ? originalLine
    : null;
}

module.exports = {
  buildGeneratedToOriginalLineMap,
  getOriginalLine,
};
