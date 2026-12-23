'use client'

import { ActionIcon, Autocomplete, Pagination, TextInput, VisuallyHidden } from '@mantine/core';
import { MediaCardGrid, SkeletonMediaCardGrid } from './CardGrid';
import BrowseActions from './BrowseActions';
import { useCallback, useEffect, useMemo, useState, type CSSProperties, type ReactNode } from 'react';
import {SpecialSort} from "@/features/media-management";
import { FilterPricePopover, FilterValuePopover } from './FilterPopover';
import { FilterVenuePopover } from './FilterVenuePopover';
import { useTranslations } from "next-intl";
import { IconCloudOff, IconDeviceTv, IconDeviceTvOff, IconLayoutGrid, IconMap, IconMapPin, IconMapPinOff, IconSearch, IconX } from '@tabler/icons-react';
import { AddressDetails, GetAddressDetails, GetUserGeoLocation, SearchLocations} from '@/shared/lib/geolocation';

import type { LatLngBounds, LatLngLiteral, Map } from 'leaflet';
import { MediaStatus } from '@/entities/media';
import { LocationStatus } from '@/shared/lib/geolocation';
import { useMediaList } from '@/features/media-management';
import { SortOptions } from '@/features/media-management';
import dynamic from 'next/dynamic';

const MapView = dynamic(() => import('./MapView'), { ssr: false });
import { useMediaQuery } from '@mantine/hooks';
import { groupBy } from '@/shared/lib/groupBy';
import { HeroGridBackground } from '@/shared/ui';
import classes from './BrowsePage.module.css';

interface StatusPanelProps {
  icon: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
}

function StatusPanel({ icon, title, description, action }: StatusPanelProps) {
  return (
    <div className={classes.status} role="status">
      <span className={classes.statusIcon} aria-hidden="true">{icon}</span>
      <p className={classes.statusTitle}>{title}</p>
      {description && <p className={classes.statusText}>{description}</p>}
      {action}
    </div>
  );
}

/** Border-box height of an element, tracked as it wraps: the sticky map sits right below the toolbar. */
function useOuterHeight<T extends HTMLElement>() {
  const [height, setHeight] = useState(0);
  const ref = useCallback((el: T | null) => {
    if (!el) return;
    const observer = new ResizeObserver(() => setHeight(el.offsetHeight));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return [ref, height] as const;
}

function BrowsePage() {

  const isMobile = useMediaQuery("(max-width: 768px)");
  const isMobileVertical = useMediaQuery("(max-width: 575px)");
  const [toolbarRef, toolbarHeight] = useOuterHeight<HTMLDivElement>();
  const defaultPos = {lat: 45.516476848520064, lng: -73.52053208741675};

  const t = useTranslations('browse');
  const sortNearest = t('browseactions.sort.nearest');
  const searchLanguage = `${t('languages.primary')},${t('languages.fallback')}`
  
  // Lists
  const ITEMS_PER_PAGE = 32;
  const [activePage, setActivePage] = useState<number>(1);
  
  // Filters
  const [draftTitleFilter, setDraftTitleFilter] = useState("");
  const [titleFilter, setTitleFilter] = useState("");
  const [draftAddressSearch, setDraftAddressSearch] = useState("");
  const [addressSearch, setAddressSearch] = useState("");
  const [locationOptions, setLocationOptions] = useState<string[]>([]);
  const [minPrice, setMinPrice] = useState<number|null>(null);
  const [maxPrice, setMaxPrice] = useState<number|null>(null);
  const [minImpressions, setMinImpressions] = useState<number|null>(null);
  const [venueIds, setVenueIds] = useState<string[]>([]);
  const [location, setLocation] = useState<LatLngLiteral | null>(null);
  

  const [sortBy, setSortBy] = useState<string>(SortOptions.priceAsc);
  
  const [mediaStatus, setMediaStatus] = useState<MediaStatus>('idle');
  const [locationStatus, setLocationStatus] = useState<LocationStatus>('idle');


  // Map
  const defaultZoom = 12;
  const [mapVisible, setMapVisible] = useState<boolean>(false);
  const [map, setMap] = useState<Map|null>(null);
  const [bbox, setBbox] = useState<LatLngBounds | null>(null);
  const [draftBbox, setDraftBbox] = useState<LatLngBounds | null>(null);
  const isMobileMapVisible = useMemo(() => (mapVisible && isMobile), [isMobile, mapVisible]);

  const filteredMediaProps = useMemo(() => ({
    title: titleFilter,
    minPrice,
    maxPrice,
    minWeeklyImpressions: minImpressions,
    venueIds: venueIds.length > 0 ? venueIds : null,
    sort: sortBy,
    latLng: location,
    bounds: bbox,
    page: activePage - 1,
    size: ITEMS_PER_PAGE
  }), [titleFilter, minPrice, maxPrice, minImpressions, venueIds, sortBy, location, bbox, activePage]);

  const { medias: media, totalPages } = useMediaList({
    filteredMediaProps: filteredMediaProps,
    loadingLocation: locationStatus === 'loading',
    setMediaStatus
  });

  // Reset to first page whenever any filter (not page itself) changes
  useEffect(() => {
    (() => {
      setActivePage(1);
    })();
  }, [titleFilter, minPrice, maxPrice, minImpressions, venueIds, sortBy, location, bbox]);

  const groupedMedia = useMemo(() => {
    const groups = groupBy(media, m => m.mediaLocation?.id ?? "unknown");
    return Object.values(groups);
  }, [media]);

  useEffect(() => {
    let cancelled = false;

    async function resolveLocation() {
      // Nothing to resolve when there's no address and sort isn't "nearest"
      if (sortBy !== SpecialSort.nearest && !addressSearch) {
        setLocation(null);
        setLocationStatus('idle');
        return;
      }

      setLocationStatus('loading');

      try {
        if (
          sortBy === SpecialSort.nearest &&
          (!addressSearch || addressSearch === sortNearest)
        ) {
          const coords = await GetUserGeoLocation();
          if (!cancelled) {
            setLocation(coords);
            setLocationStatus('success');
          }
        } else {
          const address = await GetAddressDetails(addressSearch, searchLanguage);

          if (!address){
            throw new Error();
          }

          if (!cancelled) {
            const coords = { lat: address.lat, lng: address.lng };
            setLocation(coords);
            setLocationStatus('success');
            map?.setView(coords, defaultZoom);
          }
        }
      } catch (err: unknown) {
        if (cancelled) return;

        if (err instanceof GeolocationPositionError && err.code === 1) {
          setLocationStatus('denied');
          if (sortBy === SpecialSort.nearest) {
            setSortBy(SortOptions.priceAsc);
          }
        } else {
          setLocationStatus('error');
        }
      }
    }
    resolveLocation();
    return () => { cancelled = true };
  }, [addressSearch, map, searchLanguage, sortBy, sortNearest]);



  useEffect(() => {
    (() => {
      if (addressSearch) {
        setMapVisible(true);
      }
    })();
  }, [addressSearch]);


  useEffect(() => {
    const timeout = setTimeout(async () => {
        if (!draftAddressSearch) {
          return;
        }

        const results: AddressDetails[] = await SearchLocations(draftAddressSearch, searchLanguage);

        const uniqueResults: string[] = results.map((r) => r.display_name);

        const nearest: string = sortNearest;
        const newResults = [...new Set([nearest].concat(uniqueResults))];

        setLocationOptions(newResults);
      }, 100);
      return () => clearTimeout(timeout);
  }, [draftAddressSearch, searchLanguage, sortNearest]);



  const onMove = useCallback(() => {
    setDraftBbox(map ? map.getBounds(): null)
  }, [map])

  useEffect(() => {
    const applyBbox = () => {
      if (!draftBbox) {
        setBbox(null);
        return;
      }
      setBbox(draftBbox);
    };

    const timeout = setTimeout(applyBbox, draftBbox ? 300 : 0);

    return () => clearTimeout(timeout);
  }, [draftBbox])
  
  
  useEffect(() => {
    map?.on('moveend', onMove);
    map?.on('load', onMove);
  }, [map, onMove])

  useEffect(() => {
    (() => {
      if (mapVisible) {
        setDraftBbox(map ? map.getBounds() : null);
      } else {
        setDraftBbox(null);
      }
    })();
  }, [mapVisible, map])

  const hasActiveFilters = titleFilter !== "" || addressSearch !== "" || minPrice !== null || maxPrice !== null || minImpressions !== null || venueIds.length > 0;

  function resetFilters() {
    setDraftTitleFilter("");
    setTitleFilter("");
    setDraftAddressSearch("");
    setAddressSearch("");
    setMinPrice(null);
    setMaxPrice(null);
    setMinImpressions(null);
    setVenueIds([]);
  }

  function toggleMap() {
    // On phones the map replaces the list, so go back up to where it is.
    if (isMobile) window.scrollTo(0, 0);
    setMapVisible(!mapVisible);
  }

  const filters = (
    <>
      <FilterPricePopover id='PriceFilter' minPrice={minPrice} maxPrice={maxPrice} setMinPrice={setMinPrice} setMaxPrice={setMaxPrice} />
      <FilterValuePopover id='ImpressionsFilter' value={minImpressions} setValue={setMinImpressions} label={t('browseactions.filters.impressions')} shortLabel={t('browseactions.filters.impressionsShort')} placeholder={t('browseactions.filters.impressions')} ariaLabel='Minimum Impressions Input'/>
      <FilterVenuePopover id='VenueFilter' selectedVenueIds={venueIds} setSelectedVenueIds={setVenueIds} />
      {hasActiveFilters && (
        <button type="button" className={classes.reset} onClick={resetFilters}>
          <IconX size={15} stroke={2.2} aria-hidden="true" />
          {t('browseactions.filters.reset')}
        </button>
      )}
    </>
  );

  const toolbar = (
    <div ref={toolbarRef} className={classes.toolbar} role="search" data-hides-on-scroll>
      <div className={classes.search}>
        <Autocomplete
          placeholder={t('searchAddress')}
          id='AddressSearch'
          data={locationOptions}
          aria-label={t('searchAddress')}
          value={draftAddressSearch}
          onChange={setDraftAddressSearch}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              setAddressSearch(draftAddressSearch);
            }
          }}
          classNames={{ root: classes.field, input: classes.fieldInput, section: classes.fieldSection, dropdown: classes.dropdown, option: classes.option }}
          leftSection={<IconMapPin size={18} stroke={1.8} aria-hidden="true" />}
          rightSection={
            <ActionIcon id='AddressSearchButton' className={classes.searchButton} onClick={() => setAddressSearch(draftAddressSearch)} aria-label='Enter Address Search Input'>
              <IconSearch size={16} stroke={2.2} />
            </ActionIcon>
          }
        />
        <TextInput
          placeholder={t('searchTitle')}
          id='TitleSearch'
          aria-label={t('searchTitle')}
          value={draftTitleFilter}
          onChange={(event) => setDraftTitleFilter(event.currentTarget.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              setTitleFilter(draftTitleFilter);
            }
          }}
          classNames={{ root: classes.field, input: classes.fieldInput, section: classes.fieldSection }}
          leftSection={<IconDeviceTv size={18} stroke={1.8} aria-hidden="true" />}
          rightSection={
            <ActionIcon id='TitleSearchButton' className={classes.searchButton} onClick={() => setTitleFilter(draftTitleFilter)} aria-label='Enter Title Search Input'>
              <IconSearch size={16} stroke={2.2} />
            </ActionIcon>
          }
        />
      </div>
      <BrowseActions filters={filters} setSortBy={setSortBy} sortSelectValue={sortBy} />
    </div>
  );

  const resetAction = hasActiveFilters ? (
    <button type="button" className={classes.ghostButton} onClick={resetFilters}>
      {t('browseactions.filters.reset')}
    </button>
  ) : null;

  function results() {
    if (locationStatus === 'loading' && sortBy === SpecialSort.nearest) return <SkeletonMediaCardGrid />;
    if (locationStatus === 'denied') return <StatusPanel icon={<IconMapPinOff size={26} stroke={1.7} />} title={t('nomedia.locationDenied')} />;
    if (mediaStatus === 'error') return <StatusPanel icon={<IconCloudOff size={26} stroke={1.7} />} title={t('nomedia.failedToLoad')} />;
    if (mediaStatus === 'empty') {
      return (
        <StatusPanel
          icon={<IconDeviceTvOff size={26} stroke={1.7} />}
          title={t('nomedia.notfound')}
          description={t('nomedia.changefilters')}
          action={resetAction}
        />
      );
    }
    // 'idle' covers the gap while location resolves before the first fetch
    if (mediaStatus === 'loading' || mediaStatus === 'idle') return <SkeletonMediaCardGrid />;
    return <MediaCardGrid medias={media} />;
  }

  const mapView = (
    <MapView center={location ?? defaultPos} zoom={defaultZoom} medias={groupedMedia} setMap={setMap} isMobile={isMobile} isMobileVertical={isMobileVertical} />
  );

  return (
    <div className={classes.page} style={{ "--toolbar-h": `${toolbarHeight}px` } as CSSProperties}>
      <HeroGridBackground className={classes.ground} />

      {isMobileMapVisible ? (
        <div className={classes.mapStage}>
          {mapView}
          <div className={classes.mapStageBar}>{toolbar}</div>
        </div>
      ) : (
        <div className={classes.container} data-split={mapVisible || undefined}>
          {/* Heading for screen readers and search engines only. */}
          <VisuallyHidden component="h1">{t('title')}</VisuallyHidden>
          {toolbar}
          <div className={classes.split}>
            <div className={classes.results}>{results()}</div>
            {mapVisible && <div className={classes.mapPanel}>{mapView}</div>}
          </div>
        </div>
      )}

      {totalPages > 1 && (
        <Pagination
          className={classes.pagination}
          classNames={{ control: classes.pageControl }}
          total={totalPages}
          value={activePage}
          onChange={setActivePage}
          size="md"
          radius="xl"
        />
      )}

      <button type="button" className={classes.mapButton} aria-pressed={mapVisible} onClick={toggleMap}>
        {mapVisible ? <IconLayoutGrid size={20} stroke={2} aria-hidden="true" /> : <IconMap size={20} stroke={2} aria-hidden="true" />}
        {mapVisible ? t('closeMap') : t('openMap')}
      </button>
    </div>
  );
}

export default BrowsePage;
