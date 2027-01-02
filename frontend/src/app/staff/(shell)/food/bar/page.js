import { FoodAndBeverageWorkspace } from "@/components/staff/food/FoodAndBeverageWorkspace";

export const metadata = {
  title: "Food, beverage and bar — River Front Heaven",
};

export default function BarEntryPage() {
  return <FoodAndBeverageWorkspace defaultTab="bar" />;
}
