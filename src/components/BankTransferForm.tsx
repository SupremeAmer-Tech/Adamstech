"use client";

import { useState, type ChangeEvent } from "react";
import { submitBankTransfer } from "@/actions/billing";
import { uploadImage } from "@/lib/storage-client";
import { ActionForm } from "./ActionForm";

const MAX_BYTES = 20 * 1024 * 1024;

interface Props {
  invoiceId: string;
  userId: string;
}

/** The customer tells us they paid by bank transfer: a reference, a photo of the receipt, or both. */
export function BankTransferForm({ invoiceId, userId }: Props) {
  const [proofPath, setProofPath] = useState("");
  const [proofName, setProofName] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  async function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    input.value = "";
    if (!file) return;
    setUploadError(null);
    if (file.size > MAX_BYTES) {
      setUploadError("That photo is too large. Choose one under 20 MB.");
      return;
    }
    setUploading(true);
    const result = await uploadImage("payment-proofs", userId, file);
    setUploading(false);
    if (result.error !== null) {
      setUploadError(result.error);
      return;
    }
    setProofPath(result.path);
    setProofName(file.name);
  }

  return (
    <ActionForm
      action={submitBankTransfer}
      submitLabel="I have paid"
      pendingLabel="Sending..."
      className="form"
      disabled={uploading}
      onSuccess={() => {
        setProofPath("");
        setProofName("");
      }}
    >
      <input type="hidden" name="invoice_id" value={invoiceId} />
      <input type="hidden" name="proof_path" value={proofPath} />
      <label className="field">
        <span>Transfer reference or sender name</span>
        <input name="reference" maxLength={100} placeholder="For example the narration you used" />
      </label>
      <div className="field">
        <span>Proof of payment (photo or screenshot)</span>
        <label className="btn btn-quiet">
          {uploading ? "Uploading..." : proofPath ? "Choose a different photo" : "Choose a photo"}
          <input
            type="file"
            accept="image/*"
            className="visually-hidden"
            onChange={handleFile}
            disabled={uploading}
          />
        </label>
        {proofName ? <small className="hint">Attached: {proofName}</small> : null}
        {uploadError ? (
          <small role="alert" className="form-error">
            {uploadError}
          </small>
        ) : null}
      </div>
    </ActionForm>
  );
}
