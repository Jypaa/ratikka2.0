import axios from 'axios'

const date = new Date();
const days = ["sunday","monday","tuesday","wednesday","thursday","friday","saturday",];
const day = date.getDay();

const apiBase = 'https://data.itsfactory.fi/journeys'

const getAll = (lineId) => {
    return axios.get(`${apiBase}/api/1/journey-patterns?lineId=${lineId}`)
        .then(response => response.data);
}

const getStop = (stopId, oneOrThree) =>{
    if(oneOrThree === '3'){  
        const request = axios.get(`${apiBase}/api/1/journeys?stopPointId=${stopId}&dayTypes=${days[day]}&lineId=3`)
        return request.then(response =>response.data)
        }
         
    
    if(oneOrThree ==='1'){
        const request = axios.get(`${apiBase}/api/1/journeys?stopPointId=${stopId}&dayTypes=${days[day]}&lineId=1`)
        return request.then(response =>response.data)
               
    }
}

const get ={
    getAll,
    getStop,
}

export default get