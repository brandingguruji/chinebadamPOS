# Chinebadam POS — Order Bridge Web Integration (v2)

Extract these files into your Next.js POS project root (`C:\Development\chinebadam-recent`) and install `qrcode.react`:

```powershell
npm install qrcode.react
```

## Included Files
- `src/app/api/integrations/partner-order/route.ts` — Receives `POST` order notifications from the Android bridge app (`201` on valid secret) and supports `GET` health check.
- `src/app/api/integrations/pairing-config/route.ts` — Serves the QR pairing JSON payload (`webhookUrl`, `secret`, `allowedPackages`).
- `src/components/OrderBridgeQR.tsx` — Renders the pairing QR code card for your POS Settings page.

## Mount the QR Code on `/settings/store`
Open `src/app/settings/store/page.tsx`, import `OrderBridgeQR`, and render `<OrderBridgeQR />` below the **Store Profile & Branding** card.
