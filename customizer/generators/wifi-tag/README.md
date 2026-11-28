# Wi-Fi tag QR layout

Every code reserves **four clear modules on each side**, plus the existing 1 mm edge pad for unframed layouts. This follows the QR Code quiet-zone requirement: https://www.qrcode.com/en/howto/code.html . Frames start after the four-module quiet zone and the selected frame gap. Borders and label bands reduce the available area before code size is computed.

A denser payload or smaller code still must meet the existing 0.6 mm module floor; the builder rejects a too-fine code with corrective guidance and never repeats a password in its error. Default title and network labels remain separate from the quiet zone. A small printed code can remain marginal even when its geometric margins are correct: print a sample and test it with the intended devices.

The password continues to exist only in private local QR geometry. This layout correction adds no field or payload and does not change the sensitive-data redaction contract. Existing saved settings remain valid; code size can decrease slightly to reserve the required clear margin.
