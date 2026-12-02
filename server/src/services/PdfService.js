const PDFDocument = require('pdfkit');

const inr = (v) => (v === null || v === undefined ? '-' : `Rs. ${Number(v).toFixed(2)}`);
const num = (v, d = 2) => (v === null || v === undefined ? 'not in ICAR table' : Number(v).toFixed(d));

class PdfService {
  feedPlanPdf(p, res) {
    const doc = new PDFDocument({ margin: 50 });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=feed-plan-${p.id}.pdf`);
    doc.pipe(res);

    doc.fontSize(20).text('Vet Darpan - Livestock Feed Optimizer', { align: 'center' });
    doc.fontSize(11).text(`Feed plan #${p.id}${p.plan_name ? ` - ${p.plan_name}` : ''}`, { align: 'center' });
    doc.moveDown();

    doc.fontSize(14).text('Animal');
    doc.fontSize(11)
      .text(`Type: ${p.animal_type}    Breed: ${p.breed_name}`)
      .text(`Body weight: ${p.body_weight_kg} kg    Stage of lactation: ${p.lactation_stage}`)
      .text(`Actual milk yield: ${p.actual_milk_yield_l} L/day (${p.milk_yield_level})    Milk fat: ${p.milk_fat_pct}%`);
    doc.moveDown();

    doc.fontSize(14).text('Daily nutrient requirements (ICAR 2024)');
    doc.fontSize(11)
      .text(`DM ${num(p.daily_dm_kg)} kg   TDN ${num(p.daily_tdn_kg)} kg   ME ${num(p.daily_me_mcal)} Mcal`)
      .text(`CP ${num(p.daily_cp_g, 1)} g   MP ${num(p.daily_mp_g, 1)} g   RDP ${num(p.daily_rdp_g, 1)} g   RUP ${num(p.daily_rup_g, 1)} g`)
      .text(`Ca: ${num(p.daily_calcium_g, 1)}   P: ${num(p.daily_phosphorus_g, 1)}`);
    doc.moveDown();

    doc.fontSize(14).text(`Feed plan (${p.optimizer_type.replace('_', ' ')}, ${p.plan_duration_days} days, ${p.feeds_per_day} feeds/day)`);
    doc.fontSize(10);
    (p.items || []).forEach((i) => {
      const where = i.is_from_stock ? ' [from your stock]' : '';
      doc.text(
        `${i.ingredient_name}${where}: ${Number(i.quantity_per_day_kg).toFixed(2)} kg/day (${Number(i.quantity_per_feed_kg).toFixed(2)} kg per feed), ` +
          `total ${Number(i.total_quantity_kg).toFixed(1)} kg, price ${inr(i.price_per_kg)}/kg, cost/day ${inr(i.cost_per_day)}`
      );
    });
    doc.moveDown();
    doc.fontSize(11)
      .text(`Daily feed cost: ${inr(p.daily_feed_cost)}`)
      .text(`Total plan cost (${p.plan_duration_days} days): ${inr(p.total_plan_cost)}`);
    doc.end();
  }
}

module.exports = new PdfService();
