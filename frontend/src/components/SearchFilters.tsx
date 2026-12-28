import type { SortOption } from "../types";

interface SearchFiltersProps {
  category: string;
  sortBy: SortOption;
  categories: string[];
  onCategoryChange: (value: string) => void;
  onSortChange: (value: SortOption) => void;
}

const fieldClass =
  "w-full rounded-xl border border-[#c9d8e8] bg-white px-3.5 py-2.5 text-sm text-[#12233a] transition focus:border-[#12233a] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0072bc]/30";

export function SearchFilters({
  category,
  sortBy,
  categories,
  onCategoryChange,
  onSortChange,
}: SearchFiltersProps) {
  return (
      <form
        aria-label="Filter products"
        onSubmit={(e) => e.preventDefault()}
        className="flex flex-wrap gap-4"
      >
        <div>
          <label htmlFor="category" className="sr-only">
            Category
          </label>
          <select
            id="category"
            value={category}
            onChange={(e) => onCategoryChange(e.target.value)}
            className={`${fieldClass} `}
          >
            <option value="">All categories</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="sort" className="sr-only">
            Sort by
          </label>
          <select
            id="sort"
            value={sortBy}
            onChange={(e) => onSortChange(e.target.value as SortOption)}
            className={`${fieldClass} `}
          >
            <option value="featured">Featured</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
            <option value="rating">Top Rated</option>
          </select>
        </div>
      </form>
  );
}
