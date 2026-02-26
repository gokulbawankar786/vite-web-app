import React, { useState, useRef, useEffect, useCallback } from 'react';
import { searchAPI, inquiryAPI } from '../api';
import toast from 'react-hot-toast';
import useAuthStore from '../store/authStore';

const QUICK_SEARCHES = ['Combiflam Tab', 'Crocin 500mg', 'Augmentin 625', 'Dolo 650mg', 'Pantocid 40mg', 'Metformin 500mg'];
const PIN_COLORS = ['#00b86b','#3d6bff','#f5a623','#e84855','#8b5cf6','#06b6d4'];

export default function SearchPage() {
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [results, setResults] = useState(null);
  const [searchMeta, setSearchMeta] = useState(null);
  const [loading, setLoading] = useState(false);
  const [expanded, setExpanded] = useState(null);
  const [filter, setFilter] = useState('distance');
  const [city, setCity] = useState('Nagpur');
  const acTimer = useRef(null);
  const inputRef = useRef(null);
  const user = useAuthStore(s => s.user);

  // Autocomplete with debounce
  useEffect(() => {
    clearTimeout(acTimer.current);
    if (query.length < 2) { setSuggestions([]); setShowSuggestions(false); return; }
    acTimer.current = setTimeout(async () => {
      try {
        const { data } = await searchAPI.autocomplete(query);
        setSuggestions(data.suggestions || []);
        setShowSuggestions(true);
      } catch { setSuggestions([]); }
    }, 280);
    return () => clearTimeout(acTimer.current);
  }, [query]);

  async function doSearch(q, searchCity = city) {
    if (!q?.trim()) return;
    setLoading(true);
    setResults(null);
    setExpanded(null);
    setShowSuggestions(false);
    try {
      const { data } = await searchAPI.search({
        q: q.trim(),
        city: searchCity,
        sortBy: filter,
        page: 1,
        limit: 20,
      });
      setResults(data.results || []);
      setSearchMeta({ query: q, message: data.message, isLocal: data.isLocalResult, total: data.total, matchedProducts: data.matchedProducts });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Search failed. Please try again.');
    } finally { setLoading(false); }
  }

  async function sendInquiry(agencyId, productId, agencyName) {
    try {
      await inquiryAPI.send({ agencyId, productId, quantity: 1, message: `Interested in this product. Please share availability.` });
      toast.success(`Inquiry sent to ${agencyName}!`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to send inquiry.');
    }
  }

  const cityOptions = ['Nagpur', 'Mumbai', 'Pune', 'Delhi', 'Hyderabad', 'Bangalore', 'Chennai', 'All India'];

  return (
    <div>
      {/* Hero Search */}
      <div className="search-hero">
        <div className="sh-kicker"><span className="pulse" style={{width:7,height:7,borderRadius:'50%',background:'#4dcc99',display:'inline-block'}}/>Live stock data</div>
        <h2 className="sh-title">Find <em>Stockists</em> Near You</h2>
        <p className="sh-sub">Search any medicine — see which stockists have it in stock, with pricing</p>

        <div style={{display:'flex',gap:8,marginBottom:12,position:'relative',zIndex:1,flexWrap:'wrap'}}>
          <select value={city} onChange={e=>setCity(e.target.value)}
            style={{padding:'8px 14px',borderRadius:9,border:'none',background:'rgba(255,255,255,.15)',color:'#fff',fontSize:13,fontFamily:'Outfit,sans-serif',fontWeight:600,outline:'none',cursor:'pointer'}}>
            {cityOptions.map(c=><option key={c} value={c} style={{color:0,background:'#1e2d42'}}>{c}</option>)}
          </select>
          <span style={{fontSize:12,color:'rgba(255,255,255,.45)',alignSelf:'center'}}>↑ Select city to search locally, or choose "All India"</span>
        </div>

        <div className="search-bar">
          <div className="search-input-wrap" style={{position:'relative'}}>
            <span className="search-input-icon">🔍</span>
            <input ref={inputRef} className="search-input" value={query}
              onChange={e=>setQuery(e.target.value)}
              onKeyDown={e=>e.key==='Enter'&&doSearch(query)}
              placeholder="Search medicine... e.g. Combiflam Tab, Crocin 500mg, Azithromycin"
              autoComplete="off"/>
            {showSuggestions && suggestions.length > 0 && (
              <div className="autocomplete-box">
                {suggestions.map(p=>(
                  <div key={p._id} className="ac-item" onClick={()=>{setQuery(p.name);doSearch(p.name);setShowSuggestions(false);}}>
                    <div className="ac-name">{p.name}<span className="ac-cat">{p.category}</span></div>
                    <div className="ac-generic">{p.genericName} · {p.manufacturer}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
          <button className="search-btn" onClick={()=>doSearch(query)} disabled={loading}>
            {loading ? '...' : 'Search'}
          </button>
        </div>

        <div className="quick-tags">
          {QUICK_SEARCHES.map(q=>(
            <span key={q} className="qtag" onClick={()=>{setQuery(q);doSearch(q);}}>{q}</span>
          ))}
        </div>
      </div>

      {/* Loading */}
      {loading && (
        <div style={{textAlign:'center',padding:'60px 20px'}}>
          <div className="spinner"/>
          <p className="txt-m" style={{fontSize:14}}>Searching stockists in {city}...</p>
        </div>
      )}

      {/* Results */}
      {!loading && results !== null && (
        <>
          {/* City fallback banner */}
          {searchMeta && !searchMeta.isLocal && results.length > 0 && (
            <div className="fallback-banner mb-4">
              <span className="icon">📦</span>
              <div className="text">
                <strong>No stock found in {city}.</strong> Showing stockists from other cities who carry this medicine. You can contact them for delivery or plan a pickup.
              </div>
            </div>
          )}

          {results.length === 0 ? (
            <div className="empty">
              <div className="empty-icon">😔</div>
              <div className="empty-t">No stockists found</div>
              <div className="empty-s" style={{marginBottom:16}}>"{searchMeta?.query}" is not currently available with any stockist.</div>
              <button className="btn btn-o" onClick={()=>doSearch(query,'All India')}>🌍 Search All India</button>
            </div>
          ) : (
            <>
              {/* Results header + map */}
              <div className="grid-2 mb-4">
                <div className="card">
                  <div style={{fontWeight:800,fontSize:15,marginBottom:6}}>
                    {searchMeta?.total} Stockist{searchMeta?.total!==1?'s':''} Found
                  </div>
                  <div className="txt-sm txt-m" style={{marginBottom:14}}>
                    {searchMeta?.isLocal ? `In ${city}` : '⚠️ From other cities (none in your city)'}
                    {searchMeta?.matchedProducts?.length > 0 && (
                      <span> · Product: <strong style={{color:'var(--ink)'}}>{searchMeta.matchedProducts[0]?.name}</strong></span>
                    )}
                  </div>
                  <div style={{display:'flex',gap:7,flexWrap:'wrap'}}>
                    {['distance','rating','price'].map(f=>(
                      <button key={f} className={`filter-chip${filter===f?' active':''}`} onClick={()=>{setFilter(f);doSearch(query);}}>
                        {f==='distance'?'📍 Nearest':f==='rating'?'⭐ Top Rated':'💰 Best Price'}
                      </button>
                    ))}
                  </div>
                </div>
                {/* Map */}
                <div className="map-box">
                  <div className="map-grid"/>
                  {results.map((r,i)=>(
                    <div key={i} className="map-pin"
                      style={{background:PIN_COLORS[i%PIN_COLORS.length],left:`${20+i*13}%`,top:`${25+i*10}%`}}
                      title={r.agency.businessName||r.agency.name}>
                      {i+1}
                    </div>
                  ))}
                  <div className="map-you" style={{left:'48%',top:'50%'}}/>
                  <div className="map-legend">📍 You · {results.length} stockists</div>
                </div>
              </div>

              {/* Stockist cards */}
              {results.map((r, idx) => {
                const agency = r.agency;
                const product = r.products?.[0];
                const isOpen = expanded === idx;
                return (
                  <div key={idx} className={`stockist-card${isOpen?' open':''}`} onClick={()=>setExpanded(isOpen?null:idx)}>
                    <div className="sc-top">
                      <div className={`sc-rank ${idx===0?'r1':idx===1?'r2':idx===2?'r3':'rn'}`}>#{idx+1}</div>
                      <div className="sc-body">
                        <div className="sc-name">{agency.businessName||agency.name}</div>
                        <div className="sc-owner">Proprietor: {agency.name}</div>
                        <div className="sc-badges">
                          {agency.drugLicense?.verified && <span className="badge b-v">✓ Verified</span>}
                          <span className="badge b-g">✓ In Stock</span>
                          {r.distanceKm!==undefined && <span className="badge b-b">📏 {r.distanceKm} km</span>}
                          {!searchMeta?.isLocal && <span className="badge b-a">Other City</span>}
                        </div>
                        <div className="sc-meta">
                          <span className="sc-mi">📍 {agency.address?.area}, {agency.address?.city}</span>
                          {r.distanceKm!==undefined && <span className="sc-mi">📏 {r.distanceKm} km away</span>}
                          {agency.rating>0 && <span className="sc-mi">⭐ {agency.rating} ({agency.totalReviews})</span>}
                          <span className="sc-mi">📞 {agency.mobile}</span>
                        </div>
                      </div>
                      {product && (
                        <div className="sc-price-block">
                          <div className="sc-price">₹{product.price}</div>
                          <div className="sc-price-lbl">per unit</div>
                          <div style={{fontSize:11,color:'var(--muted)',marginTop:4}}>Min: {product.minOrderQty||1}</div>
                        </div>
                      )}
                    </div>

                    {isOpen && (
                      <div className="sc-expand" onClick={e=>e.stopPropagation()}>
                        <div className="grid-2" style={{marginBottom:12}}>
                          <div>
                            <div className="txt-xs txt-m fw-7" style={{letterSpacing:.5,marginBottom:8}}>CONTACT DETAILS</div>
                            <div className="txt-sm mb-2">📞 {agency.mobile}</div>
                            <div className="txt-sm mb-2">🏠 {agency.address?.line1||''} {agency.address?.area}, {agency.address?.city} – {agency.address?.pincode}</div>
                            {agency.drugLicense?.number && <div className="txt-sm mb-2">💊 DL: {agency.drugLicense.number}</div>}
                          </div>
                          <div>
                            <div className="txt-xs txt-m fw-7" style={{letterSpacing:.5,marginBottom:8}}>STOCK INFO</div>
                            {r.products?.map((p,pi)=>(
                              <div key={pi} className="txt-sm mb-2">
                                <strong>{p.product?.name||'Product'}</strong><br/>
                                <span className="txt-m">Price: ₹{p.price} · Stock: {p.stockQty} units</span>
                              </div>
                            ))}
                          </div>
                        </div>
                        <div className="sc-actions">
                          <button className="btn btn-p btn-sm" onClick={()=>sendInquiry(agency._id, r.products?.[0]?.product?._id, agency.businessName||agency.name)}>
                            📨 Send Inquiry
                          </button>
                          <button className="btn btn-o btn-sm" onClick={()=>toast.success('Saved to favourites!')}>💾 Save</button>
                          <a className="btn btn-o btn-sm" href={`tel:${agency.mobile}`}>📞 Call</a>
                          {!searchMeta?.isLocal && (
                            <button className="btn btn-o btn-sm" onClick={()=>toast.success('WhatsApp opened!')}>💬 WhatsApp</button>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </>
          )}
        </>
      )}

      {/* Initial state */}
      {!loading && results === null && (
        <div className="empty">
          <div className="empty-icon">💊</div>
          <div className="empty-t">Search for a Medicine</div>
          <div className="empty-s">Type any product name above to instantly find nearby stockists</div>
        </div>
      )}
    </div>
  );
}
