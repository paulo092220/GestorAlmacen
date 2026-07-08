let timeOffset = 0;

export async function syncRealTime() {
  try {
    const res = await fetch('https://worldtimeapi.org/api/ip');
    if (res.ok) {
      const data = await res.json();
      const realTime = new Date(data.datetime).getTime();
      const localTime = Date.now();
      timeOffset = realTime - localTime;
      console.log('Hora sincronizada con servidor externo (IP). Offset:', timeOffset);
    }
  } catch (e) {
    console.warn("No se pudo sincronizar la hora real. Usando hora local.", e);
  }
}

export function getRealDate() {
  return new Date(Date.now() + timeOffset);
}

export function getRealDateString() {
  const d = getRealDate();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}
