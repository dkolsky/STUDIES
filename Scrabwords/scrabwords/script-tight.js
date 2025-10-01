document.addEventListener('DOMContentLoaded', function() {
const svgNS = "http://www.w3.org/2000/svg";
const svg = document.getElementById("scrab-svg");
const textInput = document.getElementById("textInput");
const fontSelector = document.getElementById("fontSelector");
const scrambleToggle = document.getElementById("scrambleFonts");
const startBtn = document.getElementById("start");
const reorganizeBtn = document.getElementById("reorganize");
const exportBtn = document.getElementById("export");

let grid = {};
let placedWords = [];
let cellSize = 40;
let centerX = 500;
let centerY = 300;
let currentFont = "sans-serif";
let scrambleFonts = false;
let gridSizeSlider = null;

// List of available fonts from the fonts/ directory
const availableFonts = [
  "FT88-Italic",
  "Letters-Lavish",
  "Louise-Regular",
  "Mess",
  "PicNic-Regular",
  "Velvelyne-Light"
];

// Mapping of font names to their file paths
const fontPaths = {
  "FT88-Italic": "./fonts/FT88-Italic.ttf",
  "Letters-Lavish": "./fonts/Letters-Lavish.otf",
  "Louise-Regular": "./fonts/Louise-Regular.ttf",
  "Mess": "./fonts/Mess.otf",
  "PicNic-Regular": "./fonts/PicNic-Regular.otf",
  "Velvelyne-Light": "./fonts/Velvelyne-Light.ttf"
};

// Cache for loaded fonts
const fontCache = {};

// Initialize slider
function initSlider() {
  gridSizeSlider = document.getElementById('gridSize');
  const gridSizeValue = document.getElementById('gridSizeValue');
  
  if (gridSizeSlider) {
    gridSizeSlider.addEventListener('input', function() {
      cellSize = parseInt(this.value);
      if (gridSizeValue) {
        gridSizeValue.textContent = this.value;
      }
      // Update the grid if we have text
      if (textInput && textInput.value.trim()) {
        reorganizeWords(textInput.value);
      }
    });
  }
}

function clearSVG() {
  while (svg.firstChild) svg.removeChild(svg.firstChild);
}

function getRandomFont() {
  const randomIndex = Math.floor(Math.random() * availableFonts.length);
  return availableFonts[randomIndex];
}

function drawText(x, y, char, id) {
  const text = document.createElementNS(svgNS, "text");
  text.setAttribute("x", x);
  text.setAttribute("y", y);
  text.setAttribute("font-size", "24");
  
  // Use a random font if scramble is enabled, otherwise use the selected font
  const fontToUse = scrambleFonts ? getRandomFont() : currentFont;
  text.setAttribute("font-family", fontToUse);
  
  text.setAttribute("fill", "black");
  text.setAttribute("text-anchor", "middle");
  text.setAttribute("alignment-baseline", "middle");
  text.textContent = char;
  if (id) text.setAttribute("id", id);
  svg.appendChild(text);
}

function drawShape(type, x, y, size) {
  let shape;
  const half = size / 2;
  switch (type) {
    case "circle":
      shape = document.createElementNS(svgNS, "circle");
      shape.setAttribute("cx", x);
      shape.setAttribute("cy", y);
      shape.setAttribute("r", half);
      break;
    case "square":
      shape = document.createElementNS(svgNS, "rect");
      shape.setAttribute("x", x - half);
      shape.setAttribute("y", y - half);
      shape.setAttribute("width", size);
      shape.setAttribute("height", size);
      break;
    case "triangle":
      shape = document.createElementNS(svgNS, "polygon");
      const points = [
        [x, y - half],
        [x - half * Math.cos(Math.PI / 6), y + half / 2],
        [x + half * Math.cos(Math.PI / 6), y + half / 2],
      ].map(p => p.join(",")).join(" ");
      shape.setAttribute("points", points);
      break;
  }
  shape.setAttribute("stroke", "black");
  shape.setAttribute("fill", "none");
  shape.setAttribute("stroke-width", "1");
  svg.insertBefore(shape, svg.firstChild); // behind text
}

function placeInitialText(sentence) {
  clearSVG();
  grid = {};
  placedWords = [];

  const words = sentence.trim().split(/\s+/);
  let x = 100, y = 100;
  words.forEach((word, i) => {
    let offsetX = x;
    for (let j = 0; j < word.length; j++) {
      drawText(offsetX, y, word[j]);
      offsetX += cellSize;
    }
    y += cellSize * 1.5;
  });
}

function reorganizeWords(sentence) {
  clearSVG();
  grid = {};
  placedWords = [];
  const words = sentence.trim().split(/\s+/).filter(word => word.length > 0);

  if (words.length === 0) return;

  // Place first word
  const firstWord = words[0];
  const startX = 0, startY = 0;
  placeWordOnGrid(firstWord, startX, startY, "across");

  // Try to place remaining words multiple times with different strategies
  const remainingWords = words.slice(1);
  const unplacedWords = [];

  remainingWords.forEach(word => {
    if (!tryPlaceWord(word)) {
      unplacedWords.push(word);
    }
  });

  // Try to place unplaced words again with more flexible positioning
  unplacedWords.forEach(word => {
    if (!tryPlaceWordFlexible(word)) {
      // If still can't place, add it separately
      placeWordSeparately(word);
    }
  });

  renderGrid();
  // drawShapes(); // Commented out to disable shape drawing
}

function placeWordOnGrid(word, x, y, dir) {
  let letters = [];
  for (let i = 0; i < word.length; i++) {
    const cx = dir === "across" ? x + i : x;
    const cy = dir === "down" ? y + i : y;
    const key = `${cx},${cy}`;
    if (grid[key] && grid[key] !== word[i]) return false;
    letters.push({ char: word[i], x: cx, y: cy });
  }
  letters.forEach(({ char, x, y }) => {
    grid[`${x},${y}`] = char;
  });
  placedWords.push({ word, x, y, dir });
  return true;
}

function tryPlaceWord(word) {
  for (let placed of placedWords) {
    for (let i = 0; i < placed.word.length; i++) {
      for (let j = 0; j < word.length; j++) {
        if (placed.word[i] === word[j]) {
          const x = placed.dir === "across" ? placed.x + i : placed.x;
          const y = placed.dir === "down" ? placed.y + i : placed.y;
          const newDir = placed.dir === "across" ? "down" : "across";
          const startX = newDir === "across" ? x - j : x;
          const startY = newDir === "down" ? y - j : y;
          if (placeWordOnGrid(word, startX, startY, newDir)) return true;
        }
      }
    }
  }
  return false;
}

function tryPlaceWordFlexible(word) {
  // Try placing word with more flexibility - check all placed words again
  for (let placed of placedWords) {
    for (let i = 0; i < placed.word.length; i++) {
      for (let j = 0; j < word.length; j++) {
        if (placed.word[i].toLowerCase() === word[j].toLowerCase()) {
          const x = placed.dir === "across" ? placed.x + i : placed.x;
          const y = placed.dir === "down" ? placed.y + i : placed.y;
          const newDir = placed.dir === "across" ? "down" : "across";
          const startX = newDir === "across" ? x - j : x;
          const startY = newDir === "down" ? y - j : y;
          if (placeWordOnGrid(word, startX, startY, newDir)) return true;
        }
      }
    }
  }
  return false;
}

function placeWordSeparately(word) {
  // Find an empty area to place the word
  let attempts = 0;
  while (attempts < 50) {
    const x = Math.floor(Math.random() * 20) - 10;
    const y = Math.floor(Math.random() * 15) - 7;
    const dir = Math.random() > 0.5 ? "across" : "down";
    
    if (isAreaClear(word, x, y, dir)) {
      placeWordOnGrid(word, x, y, dir);
      return true;
    }
    attempts++;
  }
  return false;
}

function isAreaClear(word, x, y, dir) {
  for (let i = 0; i < word.length; i++) {
    const cx = dir === "across" ? x + i : x;
    const cy = dir === "down" ? y + i : y;
    const key = `${cx},${cy}`;
    if (grid[key]) return false;
    
    // Check surrounding cells for spacing
    for (let dx = -1; dx <= 1; dx++) {
      for (let dy = -1; dy <= 1; dy++) {
        if (dx === 0 && dy === 0) continue;
        const checkKey = `${cx + dx},${cy + dy}`;
        if (grid[checkKey]) return false;
      }
    }
  }
  return true;
}

function renderGrid() {
  for (let key in grid) {
    const [x, y] = key.split(",").map(Number);
    const char = grid[key];
    drawText(centerX + x * cellSize, centerY + y * cellSize, char);
  }
}

function drawShapes() {
  const shapeTypes = ["circle", "triangle", "square"];
  const numShapes = Object.keys(grid).length;
  const usedKeys = new Set(Object.keys(grid));

  let i = 0;
  while (i < numShapes) {
    const rx = Math.floor(Math.random() * 25) - 12;
    const ry = Math.floor(Math.random() * 20) - 10;
    const key = `${rx},${ry}`;
    if (!usedKeys.has(key)) {
      const type = shapeTypes[Math.floor(Math.random() * shapeTypes.length)];
      drawShape(type, centerX + rx * cellSize, centerY + ry * cellSize, cellSize * 0.65);
      usedKeys.add(key);
      i++;
    }
  }
}

// Function to convert text to path using opentype.js
function textToPath(textElement, font) {
  const char = textElement.textContent;
  const fontSize = parseFloat(textElement.getAttribute("font-size") || "24");
  const x = parseFloat(textElement.getAttribute("x") || "0");
  const y = parseFloat(textElement.getAttribute("y") || "0");
  
  // Get the path data for the character
  const path = font.getPath(char, x, y, fontSize);
  
  // Create SVG path element
  const pathElement = document.createElementNS(svgNS, "path");
  pathElement.setAttribute("d", path.toPathData(2)); // 2 decimal places
  pathElement.setAttribute("fill", textElement.getAttribute("fill") || "black");
  
  return pathElement;
}

// Function to load a font
function loadFont(fontName) {
  return new Promise((resolve, reject) => {
    // Check if font is already loaded
    if (fontCache[fontName]) {
      resolve(fontCache[fontName]);
      return;
    }
    
    // Check if this is a default font
    if (fontName === "sans-serif" || !fontPaths[fontName]) {
      // For default fonts, we'll use a fallback
      // In a real implementation, you might want to handle this differently
      reject(new Error(`Cannot outline default font: ${fontName}`));
      return;
    }
    
    // Load the font using opentype.js
    opentype.load(fontPaths[fontName], (err, font) => {
      if (err) {
        reject(err);
      } else {
        fontCache[fontName] = font;
        resolve(font);
      }
    });
  });
}

// Function to outline fonts in the SVG
async function outlineFontsInSVG(svgElement) {
  // Clone the SVG to avoid modifying the original
  const clone = svgElement.cloneNode(true);
  
  // Get all text elements
  const textElements = clone.querySelectorAll("text");
  
  // Keep track of which fonts we need to load
  const fontsToLoad = new Set();
  
  // Collect all unique font families
  textElements.forEach(textElement => {
    const fontFamily = textElement.getAttribute("font-family") || "sans-serif";
    fontsToLoad.add(fontFamily);
  });
  
  // Load all required fonts
  const fontPromises = Array.from(fontsToLoad).map(fontName => 
    loadFont(fontName).catch(err => {
      console.warn(`Failed to load font ${fontName}:`, err);
      return null;
    })
  );
  
  const fonts = await Promise.all(fontPromises);
  const fontMap = {};
  Array.from(fontsToLoad).forEach((fontName, index) => {
    fontMap[fontName] = fonts[index];
  });
  
  // Convert text elements to paths
  const elementsToReplace = [];
  textElements.forEach(textElement => {
    const fontFamily = textElement.getAttribute("font-family") || "sans-serif";
    const font = fontMap[fontFamily];
    
    // Only convert if we successfully loaded the font
    if (font) {
      try {
        const pathElement = textToPath(textElement, font);
        elementsToReplace.push({ old: textElement, new: pathElement });
      } catch (err) {
        console.warn(`Failed to convert text to path for font ${fontFamily}:`, err);
      }
    }
  });
  
  // Replace text elements with path elements
  elementsToReplace.forEach(({ old: oldElement, new: newElement }) => {
    oldElement.parentNode.replaceChild(newElement, oldElement);
  });
  
  return clone;
}

async function exportSVG() {
  try {
    // Outline fonts in the SVG
    const outlinedSVG = await outlineFontsInSVG(svg);
    
    // Add xmlns attribute
    outlinedSVG.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    
    // Serialize to string
    const data = new XMLSerializer().serializeToString(outlinedSVG);
    
    // Create blob and download
    const blob = new Blob([data], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "scrabwords.svg";
    a.click();
    URL.revokeObjectURL(url);
  } catch (err) {
    console.error("Error exporting SVG:", err);
    alert("Error exporting SVG. Check console for details.");
  }
}

// Event listeners
fontSelector.addEventListener("change", () => {
  currentFont = fontSelector.value;
});

scrambleToggle.addEventListener("change", () => {
  scrambleFonts = scrambleToggle.checked;
});

startBtn.addEventListener("click", () => {
  const text = textInput.value;
  currentFont = fontSelector.value;
  placeInitialText(text);
});

reorganizeBtn.addEventListener("click", () => {
  const text = textInput.value;
  currentFont = fontSelector.value;
  reorganizeWords(text);
});

exportBtn.addEventListener("click", exportSVG);

// Initialize slider
initSlider();
});