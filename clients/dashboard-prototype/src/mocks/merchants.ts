// Module Merchants (the contracted dealers a firm buys from): who they are, the contract with them, their warehouses and
// where each one is, so the distance from a warehouse to a site can be told. Their files and their chat are the Files and
// Chat modules' (level and scope "merchant"); this module keeps only the dealers and their warehouses. Example data.
import { createStore, newId } from "@/mocks/util";

export type Warehouse = { id: string; name: string; address: string; lat: number; lng: number };
export type Merchant = {
  id: string;
  name: string;
  contact: string;
  phone: string;
  email: string;
  address: string;
  /** The number of the framework contract with the dealer and the discount it gives. */
  contractNo: string;
  discountPercent: number;
  paymentDays: number;
  /** What the firm buys there, in a few words. */
  goods: string;
  warehouses: Warehouse[];
};

const wh = (id: string, name: string, address: string, lat: number, lng: number): Warehouse => ({ id, name, address, lat, lng });

const merchants: Merchant[] = [
  {
    id: "mc-gc-vipava",
    name: "Gradbeni center Vipava d.o.o.",
    contact: "Marko Zupančič",
    phone: "+386 5 000 31 00",
    email: "prodaja@gradbeni-center.example",
    address: "Tovarniška cesta 14, Ajdovščina",
    contractNo: "OP-2025-031",
    discountPercent: 12,
    paymentDays: 30,
    goods: "Cement, malta, opeka, izolacija, lepila za fasade",
    warehouses: [wh("wh-glavno", "Glavno skladišče", "Tovarniška cesta 14, Ajdovščina", 45.8867, 13.9094), wh("wh-prodajalna-vipava", "Prodajalna Vipava", "Glavni trg 2, Vipava", 45.8459, 13.9625)],
  },
  {
    id: "mc-kovinar",
    name: "Kovinar trgovina d.o.o.",
    contact: "Sabina Pirc",
    phone: "+386 5 000 42 20",
    email: "info@kovinar.example",
    address: "Industrijska cesta 8, Nova Gorica",
    contractNo: "OP-2024-118",
    discountPercent: 8,
    paymentDays: 45,
    goods: "Armatura, jeklo, okovje, orodje, varovalna oprema",
    warehouses: [wh("wh-nova-gorica", "Skladišče Nova Gorica", "Industrijska cesta 8, Nova Gorica", 45.9561, 13.6486)],
  },
  {
    id: "mc-les-idrija",
    name: "Les in strešniki Idrija",
    contact: "Jernej Kenda",
    phone: "+386 5 000 55 71",
    email: "narocila@les-idrija.example",
    address: "Cesta Marije Reynaud 5, Idrija",
    contractNo: "OP-2026-004",
    discountPercent: 5,
    paymentDays: 30,
    goods: "Les, strešniki, kritine, leseni elementi",
    warehouses: [wh("wh-idrija", "Žaga in skladišče", "Cesta Marije Reynaud 5, Idrija", 46.0029, 14.0295)],
  },
];

const store = createStore({ merchants });
export const useMerchants = store.use;
export const merchantById = (state: { merchants: Merchant[] }, id: string | undefined) => state.merchants.find((m) => m.id === id);
export const listMerchantRefs = () => store.get().merchants.map(({ id, name }) => ({ id, name }));
export const warehouseOf = (state: { merchants: Merchant[] }, merchantId: string, warehouseId: string) => merchantById(state, merchantId)?.warehouses.find((w) => w.id === warehouseId);

export function saveMerchant(input: Omit<Merchant, "id"> & { id?: string }): string {
  const state = store.get();
  const id = input.id ?? newId("mc-");
  const merchant: Merchant = { ...input, id };
  store.set({ merchants: input.id ? state.merchants.map((m) => (m.id === id ? merchant : m)) : [merchant, ...state.merchants] });
  return id;
}

export function deleteMerchant(id: string) {
  store.set({ merchants: store.get().merchants.filter((m) => m.id !== id) });
}

export const newWarehouse = (): Warehouse => ({ id: newId("wh"), name: "", address: "", lat: 0, lng: 0 });
