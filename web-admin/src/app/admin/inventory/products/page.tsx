export default async function ProductsPage() {
  await new Promise((r) => setTimeout(r, 500));

  return (
    <div>
      <h1>Productos</h1>
      <p>Esta es la página de productos.</p>
    </div>
  );
}