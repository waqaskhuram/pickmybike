"use client";

export function PrintButton() {
  return (
    <button type="button" onClick={printInvoice}>
      Print / Save PDF
    </button>
  );
}

function printInvoice() {
  document.body.dataset.printInvoice = "true";
  try {
    window.print();
  } finally {
    delete document.body.dataset.printInvoice;
  }
}
