# Paint on Images

A simple and intuitive web application that allows users to draw and paint on top of selected images.

## Features

- 🎨 **Drawing Tools**: Brush and eraser with adjustable size
- 🎨 **Color Picker**: Choose any color for drawing
- 🖼️ **Image Gallery**: Select from pre-loaded images or upload your own
- 💾 **Download**: Save your artwork as PNG
- 📱 **Mobile Friendly**: Touch support for tablets and phones
- ✨ **Modern UI**: Clean and intuitive interface

## Usage

1. Open `index.html` in a web browser
2. Select an image from the gallery or upload your own
3. Use the toolbar to select your drawing tool, color, and brush size
4. Draw on the canvas
5. Download your creation when finished

## Customization

### Adding Your Own Images

To use your own images instead of the default Unsplash photos:

1. Open `app.js`
2. Locate the `DEFAULT_IMAGES` array at the top
3. Replace the URLs with paths to your own images:

```javascript
const DEFAULT_IMAGES = [
    'images/photo1.jpg',
    'images/photo2.jpg',
    'images/photo3.jpg',
    // Add more images...
];
```

4. Create an `images` folder in the same directory and add your images there

### Changing Colors

You can customize the color scheme by editing the CSS variables and gradients in `style.css`.

## Browser Support

Works in all modern browsers:
- Chrome/Edge (recommended)
- Firefox
- Safari
- Opera

## Technical Details

- Pure vanilla JavaScript (no frameworks required)
- HTML5 Canvas API for drawing
- Responsive CSS Grid layout
- No server required - runs entirely in the browser

## License

Free to use and modify for any purpose.

