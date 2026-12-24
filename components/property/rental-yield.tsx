import { loadRentEstimate } from '@/lib/rent-yield';
import { RentalYieldCalc } from '@/components/property/rental-yield-calc';

/** "Rental yield" on a sale listing: average private rents for this kind of home in the local authority (ONS), turned into a gross yield at the asking price. */
export async function RentalYield({ price, postcode, latitude, longitude, bedrooms, propertyType }: {
  price: number;
  postcode: string | null;
  latitude: number | null;
  longitude: number | null;
  bedrooms: number | null;
  propertyType: string | null;
}) {
  if (!price || price < 20000) return null;
  const est = await loadRentEstimate({ postcode, latitude, longitude, bedrooms, property_type: propertyType });
  if (!est) return null;
  return <RentalYieldCalc price={price} est={est} />;
}
