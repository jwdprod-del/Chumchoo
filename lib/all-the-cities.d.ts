declare module "all-the-cities" {
  const cities: ReadonlyArray<{ name: string; country: string; loc: { coordinates: [number, number] } }>;
  export default cities;
}
