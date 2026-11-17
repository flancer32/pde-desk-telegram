import QRCode from 'qrcode';

/** Render a Telegram login URL as a local canvas QR code. */
export const renderQrCode = (canvas, url) => QRCode.toCanvas(canvas, url, {
    errorCorrectionLevel: 'M',
    margin: 2,
    width: 256,
    color: {dark: '#000000', light: '#ffffff'},
});
