// Configuration
const SMK_API_BASE = 'https://api.smk.dk/api/v1/art';

// State
let currentPainting = null;
const state = {
    currentTool: 'brush',
    brushSize: 5,
    color: '#000000',
    isDrawing: false,
    lastX: 0,
    lastY: 0,
    currentImage: null
};

// DOM Elements
const elements = {
    canvasSection: document.getElementById('canvas-section'),
    backgroundCanvas: document.getElementById('background-canvas'),
    drawingCanvas: document.getElementById('drawing-canvas'),
    brushTool: document.getElementById('brush-tool'),
    eraserTool: document.getElementById('eraser-tool'),
    colorPalette: document.getElementById('color-palette'),
    brushSize: document.getElementById('brush-size'),
    sizeValue: document.getElementById('size-value'),
    clearCanvas: document.getElementById('clear-canvas'),
    downloadBtn: document.getElementById('download-btn'),
    newImageBtn: document.getElementById('new-image-btn'),
    newImageText: document.getElementById('new-image-text'),
    paintingInfo: document.getElementById('painting-info')
};

// Canvas contexts
let bgCtx, drawCtx;

// Initialize the application
async function init() {
    bgCtx = elements.backgroundCanvas.getContext('2d');
    drawCtx = elements.drawingCanvas.getContext('2d');
    
    setupEventListeners();
    await fetchRandomPainting();
}

// Fetch one random painting from SMK API
async function fetchRandomPainting() {
    try {
        // Show loading state
        if (elements.paintingInfo) {
            elements.paintingInfo.innerHTML = '<div class="loading">Indlæser maleri fra SMK...</div>';
        }
        
        // Fetch one random painting - specifically filtering for paintings (maleri) by Danish artists
        const maxOffset = 2344; // Approximately the number of Danish paintings available
        const offset = Math.floor(Math.random() * maxOffset);
        const response = await fetch(
            `${SMK_API_BASE}/search/?keys=*&offset=${offset}&rows=1&filters=[has_image:true],[object_names:maleri],[public_domain:true],[creator_nationality:Dansk]`
        );
        
        if (!response.ok) {
            throw new Error('API fejl');
        }
        
        const data = await response.json();
        
        if (data.items && data.items.length > 0) {
            const item = data.items[0];
            currentPainting = {
                id: item.object_number,
                title: item.titles?.[0]?.title || 'Uden titel',
                artist: (item.artist && item.artist.length > 0) ? item.artist.join(', ') : 'Ukendt kunstner',
                date: item.production_date?.[0]?.end ? new Date(item.production_date[0].end).getFullYear() : 'Ukendt',
                techniques: item.techniques ? item.techniques.join(', ') : 'Ikke oplyst',
                contentDescription: item.content_description?.[0] || '',
                artistHistory: item.production?.[0]?.history || '',
                imageUrl: item.image_native || item.image_thumbnail || ''
            };
            
            // Display painting info and load image
            displayPaintingInfo();
            loadImage(currentPainting.imageUrl);
        } else {
            throw new Error('Ingen malerier fundet');
        }
        
    } catch (error) {
        console.error('Fejl ved hentning af maleri:', error);
        if (elements.paintingInfo) {
            elements.paintingInfo.innerHTML = '<div class="info-item"><p style="color: #ef4444;">Kunne ikke hente maleri fra SMK. Prøv igen.</p></div>';
        }
        throw error; // Re-throw so loadNewPainting can handle it
    }
}

// Display painting information
function displayPaintingInfo() {
    if (!elements.paintingInfo || !currentPainting) return;
    
    const truncateText = (text, maxLength = 500) => {
        if (!text || text.length <= maxLength) return text;
        return text.substring(0, maxLength) + '...';
    };
    
    elements.paintingInfo.innerHTML = `
        <div class="info-section">
            <h3>Om maleriet</h3>
            <div class="info-item">
                <strong>Titel:</strong>
                <p>${currentPainting.title}</p>
            </div>
            <div class="info-item">
                <strong>Kunstner:</strong>
                <p>${currentPainting.artist}</p>
            </div>
            <div class="info-item">
                <strong>Dato:</strong>
                <p>${currentPainting.date}</p>
            </div>
            <div class="info-item">
                <strong>Teknik:</strong>
                <p>${currentPainting.techniques}</p>
            </div>
            ${currentPainting.contentDescription ? `
            <div class="info-item">
                <strong>Om billedet:</strong>
                <p>${truncateText(currentPainting.contentDescription, 300)}</p>
            </div>
            ` : ''}
            ${currentPainting.artistHistory ? `
            <div class="info-item">
                <strong>Om kunstneren:</strong>
                <p>${truncateText(currentPainting.artistHistory, 400)}</p>
            </div>
            ` : ''}
        </div>
    `;
}

// Load and display an image
function loadImage(source) {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    
    if (typeof source === 'string') {
        img.src = source;
    } else {
        // It's a File object
        img.src = URL.createObjectURL(source);
    }
    
    img.onload = () => {
        state.currentImage = img;
        setupCanvas(img);
    };
    
    img.onerror = () => {
        alert('Kunne ikke indlæse billedet. Prøv et andet.');
    };
}

// Setup canvas with loaded image
function setupCanvas(img) {
    // Calculate dimensions to fit screen while maintaining aspect ratio
    const maxWidth = Math.min(1200, window.innerWidth - 100);
    const maxHeight = Math.min(800, window.innerHeight - 300);
    
    let width = img.width;
    let height = img.height;
    
    if (width > maxWidth) {
        height = (maxWidth / width) * height;
        width = maxWidth;
    }
    
    if (height > maxHeight) {
        width = (maxHeight / height) * width;
        height = maxHeight;
    }
    
    // Set canvas dimensions
    elements.backgroundCanvas.width = width;
    elements.backgroundCanvas.height = height;
    elements.drawingCanvas.width = width;
    elements.drawingCanvas.height = height;
    
    // Draw the background image
    bgCtx.drawImage(img, 0, 0, width, height);
    
    // Clear any previous drawing
    drawCtx.clearRect(0, 0, width, height);
}

// Setup all event listeners
function setupEventListeners() {
    // Tool selection
    elements.brushTool.addEventListener('click', () => selectTool('brush'));
    elements.eraserTool.addEventListener('click', () => selectTool('eraser'));
    
    // Color palette
    elements.colorPalette.addEventListener('click', (e) => {
        const swatch = e.target.closest('.color-swatch');
        if (swatch) {
            selectColor(swatch.dataset.color);
            
            // Update active state
            document.querySelectorAll('.color-swatch').forEach(s => s.classList.remove('active'));
            swatch.classList.add('active');
            
            // Switch to brush if eraser is active
            if (state.currentTool === 'eraser') {
                selectTool('brush');
            }
        }
    });
    
    // Brush size
    elements.brushSize.addEventListener('input', (e) => {
        state.brushSize = parseInt(e.target.value);
        elements.sizeValue.textContent = state.brushSize;
    });
    
    // Actions
    elements.clearCanvas.addEventListener('click', clearDrawing);
    elements.downloadBtn.addEventListener('click', downloadImage);
    elements.newImageBtn.addEventListener('click', loadNewPainting);
    
    // Drawing events
    elements.drawingCanvas.addEventListener('mousedown', startDrawing);
    elements.drawingCanvas.addEventListener('mousemove', draw);
    elements.drawingCanvas.addEventListener('mouseup', stopDrawing);
    elements.drawingCanvas.addEventListener('mouseout', stopDrawing);
    
    // Touch events for mobile
    elements.drawingCanvas.addEventListener('touchstart', handleTouchStart);
    elements.drawingCanvas.addEventListener('touchmove', handleTouchMove);
    elements.drawingCanvas.addEventListener('touchend', stopDrawing);
}

// Select color from palette
function selectColor(color) {
    state.color = color;
}

// Select drawing tool
function selectTool(tool) {
    state.currentTool = tool;
    
    elements.brushTool.classList.remove('active');
    elements.eraserTool.classList.remove('active');
    
    if (tool === 'brush') {
        elements.brushTool.classList.add('active');
    } else {
        elements.eraserTool.classList.add('active');
    }
}

// Get coordinates relative to canvas
function getCoordinates(e) {
    const rect = elements.drawingCanvas.getBoundingClientRect();
    const scaleX = elements.drawingCanvas.width / rect.width;
    const scaleY = elements.drawingCanvas.height / rect.height;
    
    return {
        x: (e.clientX - rect.left) * scaleX,
        y: (e.clientY - rect.top) * scaleY
    };
}

// Start drawing
function startDrawing(e) {
    state.isDrawing = true;
    const coords = getCoordinates(e);
    state.lastX = coords.x;
    state.lastY = coords.y;
}

// Draw on canvas
function draw(e) {
    if (!state.isDrawing) return;
    
    e.preventDefault();
    
    const coords = getCoordinates(e);
    
    drawCtx.beginPath();
    drawCtx.moveTo(state.lastX, state.lastY);
    drawCtx.lineTo(coords.x, coords.y);
    
    if (state.currentTool === 'brush') {
        drawCtx.strokeStyle = state.color;
        drawCtx.globalCompositeOperation = 'source-over';
    } else if (state.currentTool === 'eraser') {
        drawCtx.globalCompositeOperation = 'destination-out';
    }
    
    drawCtx.lineWidth = state.brushSize;
    drawCtx.lineCap = 'round';
    drawCtx.lineJoin = 'round';
    drawCtx.stroke();
    
    state.lastX = coords.x;
    state.lastY = coords.y;
}

// Stop drawing
function stopDrawing() {
    state.isDrawing = false;
}

// Handle touch start
function handleTouchStart(e) {
    e.preventDefault();
    const touch = e.touches[0];
    const mouseEvent = new MouseEvent('mousedown', {
        clientX: touch.clientX,
        clientY: touch.clientY
    });
    elements.drawingCanvas.dispatchEvent(mouseEvent);
}

// Handle touch move
function handleTouchMove(e) {
    e.preventDefault();
    const touch = e.touches[0];
    const mouseEvent = new MouseEvent('mousemove', {
        clientX: touch.clientX,
        clientY: touch.clientY
    });
    elements.drawingCanvas.dispatchEvent(mouseEvent);
}

// Clear all drawing
function clearDrawing() {
    if (confirm('Er du sikker på, at du vil rydde din tegning?')) {
        drawCtx.clearRect(0, 0, elements.drawingCanvas.width, elements.drawingCanvas.height);
    }
}

// Load a new painting with cooldown
async function loadNewPainting() {
    try {
        // Disable button
        elements.newImageBtn.disabled = true;
        
        // Clear current drawing if canvas exists
        if (elements.drawingCanvas.width && elements.drawingCanvas.height) {
            drawCtx.clearRect(0, 0, elements.drawingCanvas.width, elements.drawingCanvas.height);
        }
        
        // Fetch new painting
        await fetchRandomPainting();
        
        // Start cooldown timer (5 seconds)
        let countdown = 5;
        const updateButtonText = () => {
            elements.newImageText.textContent = `Vent ${countdown}s`;
            countdown--;
            
            if (countdown < 0) {
                elements.newImageText.textContent = 'Nyt billede';
                elements.newImageBtn.disabled = false;
            } else {
                setTimeout(updateButtonText, 1000);
            }
        };
        
        updateButtonText();
    } catch (error) {
        console.error('Fejl ved indlæsning af nyt billede:', error);
        // Re-enable button if there was an error
        elements.newImageText.textContent = 'Nyt billede';
        elements.newImageBtn.disabled = false;
    }
}

// Download the final image
function downloadImage() {
    // Create a temporary canvas to combine both layers
    const tempCanvas = document.createElement('canvas');
    tempCanvas.width = elements.backgroundCanvas.width;
    tempCanvas.height = elements.backgroundCanvas.height;
    const tempCtx = tempCanvas.getContext('2d');
    
    // Draw background image
    tempCtx.drawImage(elements.backgroundCanvas, 0, 0);
    
    // Draw the drawing layer on top
    tempCtx.drawImage(elements.drawingCanvas, 0, 0);
    
    // Convert to blob and download
    tempCanvas.toBlob((blob) => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `painted-image-${Date.now()}.png`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }, 'image/png');
}

// Initialize when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}

