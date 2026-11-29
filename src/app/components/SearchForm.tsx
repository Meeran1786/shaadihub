export default function SearchForm({ compact = false, defaultService = "", defaultCity = "Hyderabad", defaultDate = "" }: { compact?: boolean; defaultService?: string; defaultCity?: string; defaultDate?: string }) {
  return (
    <form action="/vendors" className={`search-form${compact ? " search-form-compact" : ""}`}>
      <label className="search-field">
        <span>What are you looking for?</span>
        <select name="service" defaultValue={defaultService}>
          <option value="">All wedding services</option>
          <option>Function Halls</option><option>Catering</option><option>Decoration</option><option>Photography</option>
        </select>
      </label>
      <label className="search-field">
        <span>City</span>
        <select name="city" defaultValue={defaultCity}><option>Hyderabad</option></select>
      </label>
      <label className="search-field search-date">
        <span>Event date</span>
        <input name="date" type="date" aria-label="Event date" defaultValue={defaultDate} />
      </label>
      <button className="button button-primary search-submit" type="submit"><span aria-hidden="true">⌕</span> Search</button>
    </form>
  );
}
