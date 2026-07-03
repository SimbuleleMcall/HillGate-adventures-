'use client';
import { useEffect, useState, useCallback, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { SlidersHorizontal, Search, X } from 'lucide-react';
import { activityApi, extractError } from '@/lib/api';
import { Activity } from '@/types';
import ActivityCard from '@/components/activities/ActivityCard';
import { Button, Skeleton, EmptyState, SectionHeader, Spinner } from '@/components/ui';
import { clsx } from 'clsx';
import toast from 'react-hot-toast';

const CATS = [
  { key: 'all',    label: 'All' },
  { key: 'thrill', label: '🏍️ Thrill' },
  { key: 'nature', label: '🌿 Nature' },
  { key: 'team',   label: '💪 Team' },
  { key: 'water',  label: '⛵ Water' },
  { key: 'food',   label: '🍖 Food' },
];
const SORTS = [
  { value: 'popular',    label: 'Most Popular' },
  { value: 'price_asc',  label: 'Price: Low–High' },
  { value: 'price_desc', label: 'Price: High–Low' },
  { value: 'rating',     label: 'Highest Rated' },
];

function ActivitiesContent() {
  const params     = useSearchParams();
  const initSearch = params.get('search') || '';
  const initCat    = params.get('category') || 'all';

  const [activities, setActivities] = useState<Activity[]>([]);
  const [total,      setTotal]      = useState(0);
  const [loading,    setLoading]    = useState(true);
  const [cat,        setCat]        = useState(initCat);
  const [sort,       setSort]       = useState('popular');
  const [search,     setSearch]     = useState(initSearch);
  const [searchInput,setSearchInput]= useState(initSearch);
  const [page,       setPage]       = useState(1);
  const LIMIT = 12;

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await activityApi.list({
        category: cat === 'all' ? undefined : cat,
        sort, search: search || undefined,
        page, limit: LIMIT,
      });
      setActivities(data.activities);
      setTotal(data.total);
    } catch (err) { toast.error(extractError(err)); }
    finally { setLoading(false); }
  }, [cat, sort, search, page]);

  useEffect(() => { load(); }, [load]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setSearch(searchInput); setPage(1);
  };
  const clearSearch = () => { setSearchInput(''); setSearch(''); setPage(1); };
  const handleCat   = (k: string) => { setCat(k); setPage(1); };

  return (
    <>
      {/* Page Hero */}
      <div className="page-hero">
        <div className="page-hero-inner py-10">
          <p className="eyebrow mb-2">Explore</p>
          <h1 className="font-display text-display-lg text-cream leading-none">
            ALL <span className="text-amber">ACTIVITIES</span>
          </h1>
          <p className="text-stone text-sm mt-2">
            {total > 0 ? `${total} experience${total !== 1 ? 's' : ''} waiting for you` : 'Discover your next adventure'}
          </p>
        </div>
      </div>

      <div className="container py-10">
        {/* Filters bar */}
        <div className="bg-white rounded-lg shadow-card border border-cream-dark p-4 mb-8">
          <div className="flex flex-col md:flex-row gap-4 items-start md:items-center">
            {/* Category pills */}
            <div className="flex gap-2 flex-wrap flex-1">
              {CATS.map(({ key, label }) => (
                <button
                  key={key}
                  onClick={() => handleCat(key)}
                  className={clsx(
                    'px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all duration-200',
                    cat === key
                      ? 'bg-amber text-white shadow-amber'
                      : 'bg-cream-dark text-stone hover:bg-amber/15 hover:text-amber'
                  )}
                >
                  {label}
                </button>
              ))}
            </div>

            {/* Search + Sort */}
            <div className="flex gap-2 w-full md:w-auto">
              <form onSubmit={handleSearch} className="relative flex-1 md:w-56">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-stone" />
                <input
                  value={searchInput}
                  onChange={e => setSearchInput(e.target.value)}
                  placeholder="Search activities…"
                  className="input pl-8 pr-8 text-xs"
                />
                {searchInput && (
                  <button type="button" onClick={clearSearch} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone hover:text-amber">
                    <X size={13} />
                  </button>
                )}
              </form>
              <select
                value={sort}
                onChange={e => { setSort(e.target.value); setPage(1); }}
                className="select text-xs w-40"
              >
                {SORTS.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
              </select>
            </div>
          </div>
        </div>

        {/* Active search label */}
        {search && (
          <div className="flex items-center gap-2 mb-5">
            <span className="text-sm text-stone">Results for: </span>
            <span className="badge-amber text-xs px-2.5 py-0.5 rounded-full font-semibold">"{search}"</span>
            <button onClick={clearSearch} className="text-xs text-stone hover:text-amber flex items-center gap-1">
              <X size={12} /> Clear
            </button>
          </div>
        )}

        {/* Grid */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {Array(LIMIT).fill(0).map((_, i) => <Skeleton key={i} className="h-72 rounded-lg" />)}
          </div>
        ) : activities.length === 0 ? (
          <EmptyState
            icon={<SlidersHorizontal size={40} />}
            title="No activities found"
            description="Try adjusting your filters or search terms"
            action={<Button variant="outline" onClick={() => { setCat('all'); clearSearch(); }}>Clear filters</Button>}
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {activities.map(a => <ActivityCard key={a.id} activity={a} />)}
          </div>
        )}

        {/* Pagination */}
        {!loading && total > LIMIT && (
          <div className="flex justify-center items-center gap-2 mt-10">
            <Button variant="stone" size="sm" disabled={page === 1} onClick={() => setPage(p => p - 1)}>← Prev</Button>
            <span className="text-sm text-stone px-3">Page {page} of {Math.ceil(total / LIMIT)}</span>
            <Button variant="stone" size="sm" disabled={page >= Math.ceil(total / LIMIT)} onClick={() => setPage(p => p + 1)}>Next →</Button>
          </div>
        )}
      </div>
    </>
  );
}

export default function ActivitiesPage() {
  return (
    <Suspense fallback={
      <div className="container py-20 flex justify-center">
        <Spinner size={32} />
      </div>
    }>
      <ActivitiesContent />
    </Suspense>
  );
}
