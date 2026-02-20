export default async function UnitsPage() {
  await new Promise((r) => setTimeout(r, 500));

  return (
    <div>
      <h1>Unidades</h1>
      <p>Esta es la página de unidades.</p>
    </div>
  );
}