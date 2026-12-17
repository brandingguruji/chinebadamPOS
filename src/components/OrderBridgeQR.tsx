'use client';

import { useEffect, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';

type PairingConfig = {
  webhookUrl: string;
  secret: string;
  allowedPackages: string[];
};

export default function OrderBridgeQR() {
  const [config, setConfig] = useState<PairingConfig | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/integrations/pairing-config')
      .then((res) => {
        if (!res.ok) throw new Error('Failed to load pairing config');
        return res.json();
      })
      .then((data: PairingConfig) => setConfig(data))
      .catch((err) => setError(err.message));
  }, []);

  if (error) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
        {error}
      </div>
    );
  }

  if (!config) {
    return (
      <div className="rounded-xl border border-gray-200 bg-white p-6 text-sm text-gray-500">
        Loading Order Bridge QR...
      </div>
    );
  }

  const qrPayload = JSON.stringify(config);

  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
      <h2 className="text-lg font-semibold text-gray-900">
        Chinebadam Order Bridge Pairing
      </h2>
      <p className="mt-1 text-sm text-gray-600">
        Open the <strong>Chinebadam Order Bridge</strong> Android app and scan this QR code to auto-connect webhook settings.
      </p>

      <div className="mt-5 flex flex-col items-center gap-4 sm:flex-row sm:items-start">
        <div className="rounded-xl border border-gray-200 bg-white p-3">
          <QRCodeSVG value={qrPayload} size={180} level="M" includeMargin />
        </div>

        <div className="flex-1 space-y-2 text-xs text-gray-700">
          <div>
            <span className="font-semibold text-gray-900">Webhook URL:</span>
            <div className="mt-0.5 break-all rounded bg-gray-100 p-2 font-mono">
              {config.webhookUrl}
            </div>
          </div>

          <div>
            <span className="font-semibold text-gray-900">Allowed Packages:</span>
            <div className="mt-0.5 rounded bg-gray-100 p-2 font-mono">
              {config.allowedPackages.join(', ')}
            </div>
          </div>

          <div>
            <span className="font-semibold text-gray-900">Secret Status:</span>{' '}
            {config.secret ? (
              <span className="font-medium text-emerald-700">Configured</span>
            ) : (
              <span className="font-medium text-red-600">
                Missing PARTNER_WEBHOOK_SECRET in env
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
