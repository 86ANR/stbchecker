import { ChevronRight, Film, Folder, Tv } from 'lucide-react';
import type { ContentItem } from '../lib/models';

interface CatalogSidebarProps {
  categories: string[];
  selectedCategory: string | null;
  isLoadingCategories: boolean;
  contentItems: ContentItem[];
  selectedContentId: string | null;
  isLoadingContent: boolean;
  onSelectCategory: (category: string) => void;
  onSelectContent: (item: ContentItem) => void;
}

export function CatalogSidebar({
  categories,
  selectedCategory,
  isLoadingCategories,
  contentItems,
  selectedContentId,
  isLoadingContent,
  onSelectCategory,
  onSelectContent,
}: CatalogSidebarProps) {
  return (
    <div className="flex flex-col flex-1 min-h-0">
      {/* Categorías */}
      <section
        aria-label="Categorías"
        className="flex flex-col border-b border-slate-200 min-h-0"
      >
        <div className="flex items-baseline justify-between px-4 py-2.5 bg-slate-50/80 border-b border-slate-200 shrink-0">
          <h2 className="text-xs font-semibold text-slate-800">Categorías</h2>
          <span className="text-xs font-mono tabular-nums text-slate-500">
            {categories.length}
          </span>
        </div>

        <div className="overflow-auto max-h-44 bg-white">
          {isLoadingCategories ? (
            <div className="p-3 space-y-2" aria-busy="true">
              <div className="h-8 rounded bg-slate-100 animate-pulse" />
              <div className="h-8 rounded bg-slate-100 animate-pulse" />
              <div className="h-8 rounded bg-slate-100 animate-pulse" />
            </div>
          ) : categories.length === 0 ? (
            <p className="px-4 py-5 text-xs text-slate-500 text-center">
              Conecta un portal válido para cargar categorías.
            </p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {categories.map((category) => {
                const isSelected = selectedCategory === category;
                return (
                  <li key={category}>
                    <button
                      type="button"
                      onClick={() => onSelectCategory(category)}
                      aria-current={isSelected ? 'true' : undefined}
                      className={`w-full flex items-center justify-between gap-2 px-4 py-2.5 text-left text-sm transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-blue-50 text-blue-700 font-semibold'
                          : 'text-slate-700 hover:bg-slate-50 hover:text-slate-900'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <Folder
                          className={`w-4 h-4 shrink-0 ${
                            isSelected ? 'text-blue-600' : 'text-slate-400'
                          }`}
                          aria-hidden="true"
                        />
                        <span className="truncate">{category}</span>
                      </span>
                      <ChevronRight
                        className={`w-4 h-4 shrink-0 ${
                          isSelected ? 'text-blue-600' : 'text-slate-300'
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </section>

      {/* Contenido */}
      <section aria-label="Contenido" className="flex flex-col flex-1 min-h-0">
        <div className="flex items-baseline justify-between px-4 py-2.5 bg-slate-50/80 border-b border-slate-200 shrink-0">
          <h2 className="text-xs font-semibold text-slate-800">Contenido</h2>
          <span className="text-xs font-mono tabular-nums text-slate-500">
            {contentItems.length}
          </span>
        </div>

        <div className="overflow-auto flex-1 min-h-[120px] bg-white">
          {isLoadingContent ? (
            <div className="p-3 space-y-2" aria-busy="true">
              <div className="h-9 rounded bg-slate-100 animate-pulse" />
              <div className="h-9 rounded bg-slate-100 animate-pulse" />
            </div>
          ) : contentItems.length === 0 ? (
            <p className="px-4 py-6 text-xs text-slate-500 text-center">
              {selectedCategory
                ? `Sin elementos disponibles en ${selectedCategory}.`
                : 'Selecciona una categoría para listar el contenido.'}
            </p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {contentItems.map((item) => {
                const isSelected = selectedContentId === item.id;
                const Icon = item.type === 'tv' ? Tv : Film;
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => onSelectContent(item)}
                      aria-current={isSelected ? 'true' : undefined}
                      className={`w-full flex items-center gap-2.5 px-4 py-2.5 text-left text-sm transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-blue-50 text-blue-700 font-semibold'
                          : 'text-slate-700 hover:bg-slate-50 hover:text-slate-900'
                      }`}
                    >
                      <Icon
                        className={`w-4 h-4 shrink-0 ${
                          isSelected ? 'text-blue-600' : 'text-slate-400'
                        }`}
                        aria-hidden="true"
                      />
                      <span className="truncate">{item.name}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
