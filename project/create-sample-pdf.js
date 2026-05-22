// ─────────────────────────────────────────────────────────────────
//  create-sample-pdf.js
//  Generates a sample.pdf for testing the pipeline.
//  Run once with:  node create-sample-pdf.js
//
//  Uses only built-in Node.js — no extra dependencies needed.
// ─────────────────────────────────────────────────────────────────

import fs from "fs";

// A minimal valid PDF with 3 pages of machine-learning content.
// This is hand-crafted raw PDF syntax so we have zero extra dependencies.
function buildSamplePDF() {
  const pages = [
    // Page 1 — Introduction to Machine Learning
    `Introduction to Machine Learning\n\n` +
    `Machine learning is a branch of artificial intelligence that enables systems to learn ` +
    `and improve from experience without being explicitly programmed. It focuses on building ` +
    `applications that can access data and use it to learn for themselves.\n\n` +
    `The process begins with training data — a large dataset used to teach the model how to ` +
    `make predictions or decisions. During training, the algorithm adjusts its internal ` +
    `parameters to minimise prediction errors. Once trained, the model is evaluated on a ` +
    `separate test dataset to measure how well it generalises to new, unseen data.`,

    // Page 2 — Types of Machine Learning
    `Types of Machine Learning\n\n` +
    `Supervised Learning: The model learns from labelled examples. For each input in the ` +
    `training set there is a corresponding correct output. Common examples include email spam ` +
    `detection, image classification, and house price prediction.\n\n` +
    `Unsupervised Learning: The algorithm finds hidden patterns in data without any labels. ` +
    `Clustering algorithms such as k-means group similar data points together, while ` +
    `dimensionality reduction techniques like PCA compress data while preserving structure.\n\n` +
    `Reinforcement Learning: An agent learns by interacting with an environment and receiving ` +
    `rewards or penalties based on its actions. This approach has achieved superhuman ` +
    `performance in games like Chess and Go.`,

    // Page 3 — Neural Networks and Deep Learning
    `Neural Networks and Deep Learning\n\n` +
    `A neural network is a computational model loosely inspired by the human brain. It consists ` +
    `of layers of interconnected nodes called neurons. The input layer receives raw data, hidden ` +
    `layers transform it through weighted connections and activation functions, and the output ` +
    `layer produces the final prediction.\n\n` +
    `Deep learning refers to neural networks with many hidden layers. These deep architectures ` +
    `are especially powerful for unstructured data such as images, audio, and text. ` +
    `Convolutional Neural Networks (CNNs) excel at image recognition, while Transformer models ` +
    `underpin modern large language models like GPT and BERT.\n\n` +
    `Training deep networks requires large amounts of labelled data and significant compute ` +
    `power, often provided by GPUs or specialised hardware such as TPUs.`,
  ];

  // ── Build raw PDF ─────────────────────────────────────────────
  const objects = [];
  let offset = 0;
  const offsets = [];

  const push = (obj) => {
    offsets.push(offset);
    offset += obj.length;
    objects.push(obj);
  };

  // Object 1 — Catalog
  push(`1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n`);

  // Object 2 — Pages (placeholder, we'll patch Kids later)
  const pageCount = pages.length;
  const pageRefs  = Array.from({ length: pageCount }, (_, i) => `${i + 3} 0 R`).join(" ");
  push(`2 0 obj\n<< /Type /Pages /Kids [${pageRefs}] /Count ${pageCount} >>\nendobj\n`);

  // Object 3..N — Page + Content pairs
  const contentObjStart = 3 + pageCount; // content streams start after all page objects
  for (let i = 0; i < pageCount; i++) {
    const contentObjNum = contentObjStart + i;
    push(
      `${3 + i} 0 obj\n` +
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] ` +
      `/Contents ${contentObjNum} 0 R /Resources << /Font << /F1 << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> >> >> >>\n` +
      `endobj\n`
    );
  }

  // Content streams
  for (let i = 0; i < pageCount; i++) {
    const lines = pages[i].split("\n");
    let stream = "BT\n/F1 12 Tf\n";
    let y = 720;
    for (const line of lines) {
      // Escape special PDF characters
      const safe = line.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
      stream += `50 ${y} Td\n(${safe}) Tj\n0 -16 Td\n`;
      y -= 16;
    }
    stream += "ET";
    const streamBytes = Buffer.from(stream, "latin1");
    push(
      `${contentObjStart + i} 0 obj\n` +
      `<< /Length ${streamBytes.length} >>\n` +
      `stream\n${stream}\nendstream\nendobj\n`
    );
  }

  // Cross-reference table
  const xrefOffset = offset;
  const totalObjects = objects.length + 1; // +1 for object 0
  let xref = `xref\n0 ${totalObjects}\n0000000000 65535 f \n`;
  for (const o of offsets) {
    xref += String(o).padStart(10, "0") + " 00000 n \n";
  }

  const trailer =
    `trailer\n<< /Size ${totalObjects} /Root 1 0 R >>\n` +
    `startxref\n${xrefOffset}\n%%EOF\n`;

  const header = `%PDF-1.4\n`;
  return header + objects.join("") + xref + trailer;
}

// Write to disk
const pdf = buildSamplePDF();
fs.writeFileSync("./sample.pdf", pdf, "latin1");
console.log("✅ sample.pdf created successfully.");
