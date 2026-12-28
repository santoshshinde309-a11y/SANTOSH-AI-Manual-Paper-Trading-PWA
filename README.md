# SANTOSH AI — Manual Paper Trading PWA

मोफत Vercel deployment साठी तयार केलेले React + Vite Progressive Web App.

## वैशिष्ट्ये
- NIFTY, BANKNIFTY, BTCUSD, SOLUSD आणि XAUTUSD साठी manual paper trade journal.
- BUY/SELL, quantity, entry, optional stop loss आणि target.
- Exit price भरून trade close; realized P&L आणि win rate.
- Open positions, trade history, search आणि CSV export.
- PWA manifest + service worker; supported mobile browsers मध्ये home screen वर install.
- व्यवहार `localStorage` मध्ये त्याच device/browser वर साठवले जातात.
- Live orders / broker order placement नाही. Market prices स्वतः भरायचे आहेत.

## Local run
Node.js 20+ आवश्यक.

```bash
npm install
npm run dev
```

## Production build
```bash
npm run build
npm run preview
```

## Vercel वर deploy
1. या folder मधील सर्व files GitHub repository मध्ये push करा.
2. Vercel मध्ये **Add New → Project** निवडा आणि तो repository import करा.
3. Framework Preset: **Vite** (auto-detect).
4. Build Command: `npm run build`; Output Directory: `dist`.
5. Deploy क्लिक करा. Environment variables आवश्यक नाहीत.

किंवा Vercel CLI:
```bash
npm install
npx vercel
npx vercel --prod
```

## मोबाईलवर Install
1. Deploy झालेली HTTPS URL Chrome (Android) मध्ये उघडा.
2. Browser menu मधून **Install app** किंवा **Add to Home screen** निवडा.
3. iPhone Safari मध्ये Share → Add to Home Screen वापरा.

## महत्त्वाच्या मर्यादा
- हे सध्या **single-device local journal** आहे; data cloud मध्ये sync होत नाही.
- Browser data clear केल्यास trades नष्ट होऊ शकतात. वेळोवेळी CSV export करा.
- PWA offline shell उपलब्ध आहे; first visit ला एकदा internet लागेल.
- सध्याच्या V4.14 Cloudflare Worker backend मधील NSE/crypto signal endpoints या Vercel PWA मध्ये जोडलेले नाहीत. हे build manual paper trading-only आहे.
- P&L calculation = (Exit − Entry) × Quantity for BUY; reverse for SELL. Brokerage, taxes, lot size, slippage आणि leverage model included નથી.
