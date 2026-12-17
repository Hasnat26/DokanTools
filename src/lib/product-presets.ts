export type ProductPreset = { name: string; unit: string; purchase_price?: number; sale_price?: number };

export const SHOP_TYPES = [
  { value: "grocery", label: "Grocery shop" },
  { value: "pharmacy", label: "Pharmacy" },
  { value: "food", label: "Food shop / restaurant" },
  { value: "salon", label: "Salon" },
  { value: "general", label: "Other shop" }
] as const;

export const PRODUCT_PRESETS: Record<string, ProductPreset[]> = {
  grocery: [
    { name: "Rice", unit: "kg" }, { name: "Flour", unit: "kg" }, { name: "Lentils", unit: "kg" },
    { name: "Potato", unit: "kg" }, { name: "Onion", unit: "kg" }, { name: "Soybean oil", unit: "liter" },
    { name: "Salt", unit: "pack" }, { name: "Sugar", unit: "kg" }, { name: "Egg", unit: "piece" },
    { name: "Soap", unit: "piece" }, { name: "Shampoo", unit: "pack" }, { name: "Biscuits", unit: "pack" },
    { name: "Matches", unit: "box" }, { name: "Milk", unit: "liter" }, { name: "Chili", unit: "kg" }
  ],
  pharmacy: [
    { name: "Paracetamol", unit: "strip" }, { name: "ORS", unit: "pack" }, { name: "Antacid", unit: "strip" },
    { name: "Cough syrup", unit: "bottle" }, { name: "Vitamin tablets", unit: "strip" }, { name: "Bandage", unit: "piece" },
    { name: "Face mask", unit: "piece" }, { name: "Hand sanitizer", unit: "bottle" }, { name: "Thermometer", unit: "piece" },
    { name: "Cotton", unit: "pack" }, { name: "Eye drops", unit: "bottle" }, { name: "Syringe", unit: "piece" }
  ],
  food: [
    { name: "Steamed rice", unit: "plate" }, { name: "Khichuri", unit: "plate" }, { name: "Lentils", unit: "bowl" },
    { name: "Chicken", unit: "piece" }, { name: "Beef", unit: "plate" }, { name: "Paratha", unit: "piece" },
    { name: "Singara", unit: "piece" }, { name: "Samosa", unit: "piece" }, { name: "Tea", unit: "cup" },
    { name: "Coffee", unit: "cup" }, { name: "Water", unit: "bottle" }, { name: "Soft drink", unit: "bottle" }
  ],
  salon: [
    { name: "Haircut", unit: "service" }, { name: "Beard trim", unit: "service" }, { name: "Shampoo", unit: "service" },
    { name: "Facial", unit: "service" }, { name: "Hair coloring", unit: "service" }, { name: "Hair gel", unit: "piece" }
  ],
  general: [
    { name: "Product 1", unit: "piece" }, { name: "Product 2", unit: "piece" }, { name: "Product 3", unit: "piece" }
  ]
};
