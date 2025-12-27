import { useState } from 'react'
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet'
import { Bar } from 'react-chartjs-2'
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend
} from 'chart.js'
import './App.css'

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend
)

function App() {
  const [postcode, setPostcode] = useState('')
  const [location, setLocation] = useState(null)
  const [floods, setFloods] = useState([])
  const [crimes, setCrimes] = useState([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSearch = async () => {
    setError('')
    setFloods([])
    setCrimes([])
    setLocation(null)
    setLoading(true)

    try {
      // Convert postcode to coordinates
      const postRes = await fetch(
        `https://api.postcodes.io/postcodes/${postcode}`
      )
      const postData = await postRes.json()

      if (!postData.result) {
        setError('Invalid postcode')
        setLoading(false)
        return
      }

      const { latitude, longitude } = postData.result
      setLocation({ latitude, longitude })

      // Flood alerts (DEFRA)
      const floodRes = await fetch(
        `https://environment.data.gov.uk/flood-monitoring/id/floods?lat=${latitude}&long=${longitude}&dist=10`
      )
      const floodData = await floodRes.json()
      setFloods(floodData.items || [])

      // Crime data (Police API)
      const crimeRes = await fetch(
        `https://data.police.uk/api/crimes-street/all-crime?lat=${latitude}&lng=${longitude}`
      )
      const crimeData = await crimeRes.json()
      setCrimes(Array.isArray(crimeData) ? crimeData : [])
    } catch {
      setError('Error fetching data')
    }

    setLoading(false)
  }

  // Crime category counts for chart
  const crimeCategories = {}
  crimes.forEach((crime) => {
    crimeCategories[crime.category] = (crimeCategories[crime.category] || 0) + 1
  })

  const chartData = {
    labels: Object.keys(crimeCategories),
    datasets: [
      {
        label: 'Number of incidents',
        data: Object.values(crimeCategories),
        backgroundColor: '#1d70b8'
      }
    ]
  }

  return (
    <div className="container">
      <h1>Local Risk & Safety Explorer</h1>

      <p>
        This application helps users understand environmental and public safety
        risks in their local area using open UK Government data.
      </p>

      <input
        type="text"
        placeholder="Enter UK postcode (e.g. SW1A 1AA)"
        value={postcode}
        onChange={(e) => setPostcode(e.target.value)}
      />
      <button onClick={handleSearch}>Search</button>

      {loading && <p className="loading">Loading data…</p>}
      {error && <p className="error">{error}</p>}

      {location && (
        <div className="section">
          <h2>Results</h2>

          {/* Show latitude and longitude */}
          <p>
            <strong>Latitude:</strong> {location.latitude.toFixed(6)} |{' '}
            <strong>Longitude:</strong> {location.longitude.toFixed(6)}
          </p>

          {/* Map */}
          <MapContainer
            center={[location.latitude, location.longitude]}
            zoom={13}
            style={{ height: '350px', width: '100%', marginBottom: '20px' }}
          >
            <TileLayer
              attribution="&copy; OpenStreetMap contributors"
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />

            {/* Postcode marker */}
            <Marker position={[location.latitude, location.longitude]}>
              <Popup>
                Search location<br />
                {postcode.toUpperCase()}
              </Popup>
            </Marker>

            {/* Flood alert markers */}
            {floods.map(
              (flood) =>
                flood.lat &&
                flood.long && (
                  <Marker key={flood.id} position={[flood.lat, flood.long]}>
                    <Popup>{flood.description}</Popup>
                  </Marker>
                )
            )}
          </MapContainer>

          {/* Flood Alerts */}
          <div className="section">
            <h3>Flood Alerts (within 10km)</h3>
            {floods.length === 0 ? (
              <p>No active flood alerts.</p>
            ) : (
              <ul>
                {floods.map((flood) => (
                  <li key={flood.id}>{flood.description}</li>
                ))}
              </ul>
            )}
          </div>

          {/* Crime Chart */}
          <div className="section">
            <h3>Crime by Category</h3>
            {crimes.length === 0 ? (
              <p>No crime data available.</p>
            ) : (
              <Bar data={chartData} />
            )}
          </div>
        </div>
      )}
    </div>
  )
}

export default App
