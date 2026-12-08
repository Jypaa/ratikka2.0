import { useState, useEffect } from 'react';
import Aikatauluservice from './services/aikataulut';
import Aikataulut from './components/Aikataulut';
import './App.css';

const getStopsForDirection = (response, direction, startStopId, endStopId) => {
  const pattern = response.body
    .filter((item) => (
      String(item.direction) === String(direction)
      && item.stopPoints?.length
      && (!startStopId || item.stopPoints.some((stop) => stop.shortName === startStopId))
      && (!endStopId || item.stopPoints.some((stop) => stop.shortName === endStopId))
    ))
    .reduce((longest, item) => (
      !longest || item.stopPoints.length > longest.stopPoints.length ? item : longest
    ), null);

  if (!pattern) {
    throw new Error(`No journey pattern found for direction ${direction}`);
  }

  const startIndex = startStopId
    ? pattern.stopPoints.findIndex((stop) => stop.shortName === startStopId)
    : 0;
  const endIndex = endStopId
    ? pattern.stopPoints.findIndex((stop) => stop.shortName === endStopId)
    : pattern.stopPoints.length - 1;

  if (startIndex < 0 || endIndex < startIndex) {
    throw new Error(`Invalid stop range for direction ${direction}`);
  }

  return pattern.stopPoints.slice(startIndex, endIndex + 1).map((item, index) => ({
    name: item.name,
    shortName: item.shortName,
    index
  }));
};

const App = () => {
  const [saapuminen, setSaapuminen] = useState([]);
  const [pysakitB3, setPysakitB3] = useState([]);
  const [pysakitA3, setPysakitA3] = useState([]);
  const [pysakitB1, setPysakitB1] = useState([]);
  const [pysakitA1, setPysakitA1] = useState([]);
  const [AB3, setAB3] = useState('A');
  const [AB1, setAB1] = useState('B');
  const [stopA3, setStopA3] = useState('');
  const [stopB3, setStopB3] = useState('');
  const [stopA1, setStopA1] = useState('');
  const [stopB1, setStopB1] = useState('');
  const [oneOrThree, setOneOrThree ] = useState('3');
  const [tila, setTila] = useState('');
  const [selectedStop, setSelectedStop] = useState('');

  useEffect(() => {
    setSaapuminen([]);
    getPysakit();
  }, []);

  const getPysakit = async () => {
    try {
      setPysakitA3([]);
      setPysakitB3([]);
      setPysakitA1([]);
      setPysakitB1([]);
  
      const [response3, response1] = await Promise.all([
        Aikatauluservice.getAll(3),
        Aikatauluservice.getAll(1)
      ]);
      const stopsA3 = getStopsForDirection(response3, 0);
      const stopsB3 = getStopsForDirection(response3, 1, '0951', '0840');
      const stopsA1 = getStopsForDirection(response1, 0, '0905', '0872');
      const stopsB1 = getStopsForDirection(response1, 1, '0873', '0906');

      setPysakitA3(stopsA3);
      setStopA3(stopsA3[0].shortName);
      setPysakitB3(stopsB3);
      setStopB3(stopsB3[0].shortName);
      setSelectedStop(stopsA3[0].shortName);

      setPysakitA1(stopsA1);
      setStopA1(stopsA1[0].shortName);
      setPysakitB1(stopsB1);
      setStopB1(stopsB1[0].shortName);
    } catch (error) {
      console.error('Error fetching pysakit', error);
      setTila('error');
    }
  };

  const activeDirection = oneOrThree === '3' ? AB3 : AB1;
  const activeStopId = oneOrThree === '3'
    ? (AB3 === 'A' ? stopA3 : stopB3)
    : (AB1 === 'A' ? stopA1 : stopB1);

  useEffect(() => {
    if (!activeStopId) return undefined;

    let isCurrentSelection = true;
    const getAikataulut = async () => {
      setSaapuminen([]);
      setTila('');

      try {
        const response = await Aikatauluservice.getStop(activeStopId, oneOrThree);
        if (!isCurrentSelection) return;
        if (response.status === 'error') {
          setTila('error');
          return;
        }

        const arrivals = response.body
          .flatMap((journey) => journey.calls ?? [])
          .filter((call) => call.stopPoint?.shortName === activeStopId)
          .map((call) => call.arrivalTime)
          .filter(Boolean)
          .sort();

        setSaapuminen(arrivals);
      } catch (error) {
        if (!isCurrentSelection) return;
        console.error('Error fetching aikataulut', error);
        setTila('error');
      }
    };

    getAikataulut();
    const intervalId = setInterval(getAikataulut, 5 * 60 * 1000);

    return () => {
      isCurrentSelection = false;
      clearInterval(intervalId);
    };
  }, [activeDirection, activeStopId, oneOrThree]);

  const handleLineChange = async () => {
    await setOneOrThree((currentLine) => {
      const nextLine = currentLine === '1' ? '3' : '1';
      const nextStops = nextLine === '3'
        ? (AB3 === 'A' ? pysakitA3 : pysakitB3)
        : (AB1 === 'A' ? pysakitA1 : pysakitB1);
      if (nextStops.length > 0) {
        setSelectedStop(nextStops[0].shortName);
        if (nextLine === '3') {
          if (AB3 === 'A') setStopA3(nextStops[0].shortName);
          else setStopB3(nextStops[0].shortName);
        } else {
          if (AB1 === 'A') setStopA1(nextStops[0].shortName);
          else setStopB1(nextStops[0].shortName);
        }
      }
      return nextLine;
    });
  }

  const handleChange = async () => {
    if(oneOrThree === '3'){
      await setAB3((currentDirection) => {
        const nextDirection = currentDirection === 'A' ? 'B' : 'A';
        const nextStops = nextDirection === 'A' ? pysakitA3 : pysakitB3;
        if (nextStops.length > 0) {
          setSelectedStop(nextStops[0].shortName);
          if (nextDirection === 'A') setStopA3(nextStops[0].shortName);
          else setStopB3(nextStops[0].shortName);
        }
        return nextDirection;
      });
    }
    else{
      await setAB1((currentDirection) => {
        const nextDirection = currentDirection === 'A' ? 'B' : 'A';
        const nextStops = nextDirection === 'A' ? pysakitA1 : pysakitB1;
        if (nextStops.length > 0) {
          setSelectedStop(nextStops[0].shortName);
          if (nextDirection === 'A') setStopA1(nextStops[0].shortName);
          else setStopB1(nextStops[0].shortName);
        }
        return nextDirection;
      });
    }

  };

  const handleStopChange = (event) => {
    setSelectedStop(event.target.value);
    if (oneOrThree === '3') {
      if (AB3 === 'A') setStopA3(event.target.value);
      else setStopB3(event.target.value);
    } else {
      if (AB1 === 'A') setStopA1(event.target.value);
      else setStopB1(event.target.value);
    }
    
  }

  const isLineThree = oneOrThree === '3';
  const stops = isLineThree
    ? (AB3 === 'A' ? pysakitA3 : pysakitB3)
    : (AB1 === 'A' ? pysakitA1 : pysakitB1);
  const destination = isLineThree
    ? (AB3 === 'A' ? 'Sorin aukio' : 'Hervantajärvi')
    : (AB1 === 'A' ? 'Pyhällönpuisto' : 'Tays');
  const isLoading = stops.length === 0;

  return (
    <main className="app-shell">
      <section className="schedule-card" aria-live="polite">
        <header className="schedule-header">
          <div className="brand">
            <div className="brand-mark" aria-hidden="true">
              <span>{oneOrThree}</span>
            </div>
            <div>
              <p className="eyebrow">Tampereen ratikka</p>
              <h1>Linja {oneOrThree}</h1>
            </div>
          </div>
          <div className="line-switch" aria-label="Valitse linja">
            <button
              type="button"
              className={oneOrThree === '1' ? 'line-button active' : 'line-button'}
              onClick={() => oneOrThree !== '1' && handleLineChange()}
            >
              1
            </button>
            <button
              type="button"
              className={oneOrThree === '3' ? 'line-button active' : 'line-button'}
              onClick={() => oneOrThree !== '3' && handleLineChange()}
            >
              3
            </button>
          </div>
        </header>

        <div className="route-panel">
          <div className="route-copy">
            <span>Suunta</span>
            <strong>{destination}</strong>
          </div>
          <button type="button" className="direction-button" onClick={handleChange}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M7 7h11m0 0-3-3m3 3-3 3M17 17H6m0 0 3 3m-3-3 3-3" />
            </svg>
            Vaihda suuntaa
          </button>
        </div>

        <div className="stop-picker">
          <label htmlFor="stop-select">Pysäkki</label>
          <div className="select-wrap">
            <select
              id="stop-select"
              className="stop-select"
              value={selectedStop}
              onChange={handleStopChange}
              disabled={isLoading}
            >
              {stops.map((item) => (
                <option key={item.shortName}                 value={item.shortName}>
                  {item.name}
                </option>
              ))}
            </select>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="m7 10 5 5 5-5" />
            </svg>
          </div>
        </div>

        <section className="departures">
          <div className="departures-heading">
            <div>
              <p className="eyebrow">Seuraavat</p>
              <h2>Saapumisajat</h2>
            </div>
            <span className="live-badge"><i /> Päivitetään 5 min välein</span>
          </div>

          {tila === 'error' ? (
            <div className="state-message error-message">
              <strong>Aikatauluja ei juuri nyt saada</strong>
              <span>Yritä hetken kuluttua uudelleen.</span>
            </div>
          ) : isLoading ? (
            <div className="state-message">
              <span className="spinner" />
              <strong>Ladataan pysäkkejä</strong>
            </div>
          ) : saapuminen.length === 0 ? (
            <div className="state-message">
              <strong>Ei tulevia vuoroja</strong>
              <span>Valitse toinen pysäkki tai suunta.</span>
            </div>
          ) : (
            <div className="departure-list">
              {saapuminen.map((arrival, index) => (
                <Aikataulut key={`${arrival}-${index}`} ajat={arrival} />
              ))}
            </div>
          )}
        </section>
      </section>
    </main>
  );
};

export default App;
