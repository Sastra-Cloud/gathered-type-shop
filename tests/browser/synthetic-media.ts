import type { APIRequestContext } from "@playwright/test";
import { coverPdf } from "../fixtures/cover-pdfs";

export async function uploadTestPdf(request: APIRequestContext, origin: string) {
  const response = await request.post("/api/media", {
    headers: { Origin: origin },
    multipart: {
      _payload: JSON.stringify({ alt: "Synthetic test PDF" }),
      file: {
        name: `test-${crypto.randomUUID()}.pdf`,
        mimeType: "application/pdf",
        buffer: Buffer.from(await coverPdf({ frontOnly: true })),
      },
    },
  });
  if (!response.ok()) throw new Error(`Test PDF upload failed: ${await response.text()}`);
  return (await response.json()).doc.url as string;
}
