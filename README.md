# Image Format Saver

Microsoft Edge often serves images as WebP or AVIF, and **Save image as** keeps that format. This extension adds a right-click menu that saves any image as PNG, JPG, or WebP instead.

## Load the extension

1. Clone or download this repository.
2. Open `edge://extensions` and turn on **Developer mode**.
3. Select **Load unpacked** and choose the repository folder.

It also works in Chrome through `chrome://extensions`.

## Use it

Right-click an image, select **Save image as...**, then choose **Save as PNG**, **Save as JPG**, or **Save as WebP**. A Save As dialog opens with the original file name and the new extension.

Notes:

- JPG has no transparency, so transparent areas become white.
- Animated images save only their first frame.
- Conversion happens locally in the browser. No image data leaves your machine.

## License

[MIT](LICENSE)
