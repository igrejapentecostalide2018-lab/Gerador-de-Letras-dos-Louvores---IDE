import { jsPDF } from 'jspdf';

export function generateMinisterialPDF(
  songData,
  title = 'Música Ministerial',
  metadata = {}
) {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const PAGE_HEIGHT = doc.internal.pageSize.height;
  const PAGE_WIDTH = doc.internal.pageSize.width;
  const MARGIN_SIDE = 10;
  const MARGIN_TOP = 15;
  const MARGIN_BOTTOM = 10;
  const GUTTER = 6;

  const AVAILABLE_WIDTH = PAGE_WIDTH - 2 * MARGIN_SIDE;
  const COLUMN_WIDTH = (AVAILABLE_WIDTH - GUTTER) / 2;
  const COL1_X = MARGIN_SIDE;
  const COL2_X = MARGIN_SIDE + COLUMN_WIDTH + GUTTER;

  const drawDynamicTitle = () => {
    let titleSize = 22;
    doc.setFont('helvetica', 'bold');
    while (
      doc.getTextWidth(title.toUpperCase()) > AVAILABLE_WIDTH - 50 &&
      titleSize > 12
    ) {
      titleSize -= 1;
      doc.setFontSize(titleSize);
    }
    doc.setFontSize(titleSize);
    doc.setTextColor(20, 20, 20);
    // Título Centralizado (Mantido do Original)
    doc.text(title.toUpperCase(), PAGE_WIDTH / 2, MARGIN_TOP, {
      align: 'center',
    });

    // --- INJEÇÃO DE METADADOS (CANTO DIREITO) ---
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.text(
      `TOM: ${metadata.key || '--'}`,
      PAGE_WIDTH - MARGIN_SIDE,
      MARGIN_TOP - 2,
      { align: 'right' }
    );
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.text(
      `BPM: ${metadata.bpm || '--'} | ${metadata.time || '4/4'}`,
      PAGE_WIDTH - MARGIN_SIDE,
      MARGIN_TOP + 2,
      { align: 'right' }
    );

    doc.setFont('helvetica', 'italic');
    doc.setFontSize(8);
    doc.setTextColor(100, 100, 100);
    doc.text('Guia Ministerial & Liturgia', PAGE_WIDTH / 2, MARGIN_TOP + 5, {
      align: 'center',
    });

    doc.setDrawColor(200);
    doc.setLineWidth(0.2);
    doc.line(
      MARGIN_SIDE,
      MARGIN_TOP + 8,
      PAGE_WIDTH - MARGIN_SIDE,
      MARGIN_TOP + 8
    );
    return MARGIN_TOP + 14;
  };

  const calculateOptimalLayout = (startY) => {
    const fontSizes = [10, 9.5, 9, 8.5, 8, 7.5, 7, 6.5];
    for (let size of fontSizes) {
      const lineHeight = size * 0.5;
      const blockSpacing = size * 0.35;
      let simCursorY = startY;
      let simCursorX = COL1_X;
      let pages = 1;
      for (let block of songData) {
        doc.setFontSize(size);
        const indent =
          block.type === 'stanza' || block.type === 'spacer' ? 0 : 3;
        const usableWidth = COLUMN_WIDTH - indent;
        let textLines = [];
        if (block.type !== 'spacer') {
          textLines = doc.splitTextToSize(block.text, usableWidth);
        }
        let blockHeight;
        if (block.type === 'spacer') {
          blockHeight = lineHeight;
        } else {
          blockHeight = textLines.length * lineHeight + blockSpacing;
        }
        if (simCursorY + blockHeight > PAGE_HEIGHT - MARGIN_BOTTOM) {
          if (simCursorX === COL1_X) {
            simCursorX = COL2_X;
            simCursorY = startY - 5;
          } else {
            pages++;
            simCursorX = COL1_X;
            simCursorY = startY;
          }
        }
        simCursorY += blockHeight;
      }
      if (pages === 1) return { fontSize: size, lineHeight, blockSpacing };
    }
    return { fontSize: 9, lineHeight: 4.5, blockSpacing: 3 };
  };

  const startY = drawDynamicTitle();
  const layout = calculateOptimalLayout(startY);

  const COLORS = {
    RED: [180, 20, 20],
    BLUE: [20, 60, 150],
    BLACK: [30, 30, 30],
  };

  let cursorX = COL1_X;
  let cursorY = startY;

  songData.forEach((block) => {
    doc.setFontSize(layout.fontSize);
    if (block.type === 'chorus') {
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(...COLORS.RED);
    } else if (block.type === 'solo' || block.type === 'bridge') {
      doc.setFont('helvetica', 'bolditalic');
      doc.setTextColor(...COLORS.BLUE);
    } else {
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(...COLORS.BLACK);
    }

    const indent = block.type === 'stanza' || block.type === 'spacer' ? 0 : 3;
    const usableWidth = COLUMN_WIDTH - indent;

    let textLines = [];
    if (block.type !== 'spacer') {
      textLines = doc.splitTextToSize(block.text, usableWidth);
    }

    let blockHeight;
    if (block.type === 'spacer') {
      blockHeight = layout.lineHeight;
    } else {
      blockHeight = textLines.length * layout.lineHeight + layout.blockSpacing;
    }

    if (cursorY + blockHeight > PAGE_HEIGHT - MARGIN_BOTTOM) {
      if (cursorX === COL1_X) {
        cursorX = COL2_X;
        cursorY = startY - 5;
      } else {
        doc.addPage();
        cursorX = COL1_X;
        cursorY = 20;
        doc.setFontSize(8);
        doc.setTextColor(150);
        doc.text(`${title} (Cont.)`, PAGE_WIDTH / 2, 10, { align: 'center' });
      }
    }

    if (block.type === 'spacer') {
      cursorY += blockHeight;
    } else {
      if (
        block.type === 'chorus' ||
        block.type === 'solo' ||
        block.type === 'bridge'
      ) {
        const barColor = block.type === 'chorus' ? COLORS.RED : COLORS.BLUE;
        doc.setDrawColor(...barColor);
        doc.setLineWidth(0.6);
        const barTop = cursorY;
        const barBottom =
          cursorY +
          textLines.length * layout.lineHeight -
          layout.lineHeight * 0.2;
        doc.line(cursorX, barTop + 1, cursorX, barBottom);
      }
      if (block.type === 'chorus') doc.setTextColor(...COLORS.RED);
      else if (block.type === 'solo' || block.type === 'bridge')
        doc.setTextColor(...COLORS.BLUE);
      else doc.setTextColor(...COLORS.BLACK);

      doc.text(
        textLines,
        cursorX + indent,
        cursorY + layout.lineHeight - layout.lineHeight * 0.3
      );
      cursorY += blockHeight;
    }
  });

  const totalPages = doc.internal.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setFontSize(7);
    doc.setTextColor(180);
    doc.text(
      `Página ${i}/${totalPages}`,
      PAGE_WIDTH - MARGIN_SIDE,
      PAGE_HEIGHT - 5,
      { align: 'right' }
    );
  }

  doc.save(`${title.replace(/\s+/g, '_')}_Ministerial.pdf`);
}
