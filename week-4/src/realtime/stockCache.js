let stocks = {};
export const acceptStocks = (next) => {
  stocks = next;
};
export const withLiveStock = (product) => ({
  ...product,
  stock: stocks[product.id] ?? product.stock,
});
