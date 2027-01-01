"use client";
import { useMemo, useState } from "react";
import { Search, UtensilsCrossed } from "lucide-react";
import { Card } from "@/components/staff/ui/Card";
import { Badge } from "@/components/staff/ui/Badge";
import { Input, Select } from "@/components/staff/ui/form";
import { Table, Th, Td } from "@/components/staff/ui/Table";
import { formatLkr } from "@/lib/order-queue-helpers";

/**
 * Staff Menu tab displaying existing menu categories, items, prices, and availability.
 */
export function MenuPanel({ categories = [], menuItems = [] }) {
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("ALL");

  const filteredItems = useMemo(() => {
    const query = search.trim().toLowerCase();
    return (menuItems || []).filter((item) => {
      if (categoryFilter !== "ALL" && String(item.categoryId) !== String(categoryFilter)) {
        return false;
      }
      if (!query) return true;
      const haystack = [
        item.name || "",
        item.description || "",
        item.category?.name || "",
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(query);
    });
  }, [menuItems, categoryFilter, search]);

  return (
    <Card className="overflow-hidden">
      <div className="flex flex-wrap items-start justify-between gap-4 p-6 pb-4">
        <div>
          <h2 className="text-xl font-extrabold text-ink">Menu items</h2>
          <p className="mt-1 text-sm text-muted">
            {filteredItems.length} {filteredItems.length === 1 ? "item" : "items"} · Current menu availability and prices
          </p>
        </div>
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand">
          <UtensilsCrossed size={18} />
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-3 px-6 pb-5">
        <div className="relative min-w-[220px] flex-1">
          <Search
            size={16}
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
          />
          <Input
            aria-label="Search menu items"
            placeholder="Search menu items"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-11 pl-10 text-sm"
          />
        </div>
        <div className="w-full sm:w-52">
          <Select
            aria-label="Filter menu by category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="h-11 text-sm"
          >
            <option value="ALL">All categories</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </Select>
        </div>
      </div>

      {filteredItems.length === 0 ? (
        <div className="border-t border-line p-10 text-center text-sm text-muted">
          {search.trim() || categoryFilter !== "ALL"
            ? "No menu items match your search."
            : "No menu items available yet."}
        </div>
      ) : (
        <Table>
          <thead>
            <tr>
              <Th>Item</Th>
              <Th>Category</Th>
              <Th>Status</Th>
              <Th className="text-right">Price</Th>
            </tr>
          </thead>
          <tbody>
            {filteredItems.map((item) => (
              <tr key={item.id}>
                <Td>
                  <div className="font-semibold text-ink">{item.name}</div>
                  {item.description && (
                    <div className="mt-0.5 text-xs text-muted">{item.description}</div>
                  )}
                </Td>
                <Td className="text-muted">
                  {item.category?.name ||
                    categories.find((c) => c.id === item.categoryId)?.name ||
                    "—"}
                </Td>
                <Td>
                  <Badge tone={item.isAvailable !== false ? "green" : "grey"}>
                    {item.isAvailable !== false ? "Available" : "Unavailable"}
                  </Badge>
                </Td>
                <Td className="whitespace-nowrap text-right font-semibold text-brand">
                  {formatLkr(item.price)}
                </Td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}
    </Card>
  );
}
