// Converte linhas do banco no formato usado pelo front.
export const mapProduct = r => ({
  id: r.id, name: r.name, cat: r.category_id, cond: r.cond, storage: r.storage, color: r.color,
  battery: r.battery, compat: r.compat, price: +r.price, promo: +r.promo, stock: r.stock, min: r.min_stock,
  visible: r.visible, featured: r.featured, desc: r.description, img: r.img
});
