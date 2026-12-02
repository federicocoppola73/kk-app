/**
 * Percorsi da allenatore per la modalità Coach Path.
 * Solo la carriera da allenatore di prima squadra (club e nazionali): niente squadre B/giovanili,
 * incarichi da assistente o carriera da giocatore. Gli incarichi spezzati con la stessa squadra
 * restano separati; `to: null` indica un incarico ancora in corso.
 * Fonte: pagine Wikipedia degli allenatori, controllate a dicembre 2026. Da ricontrollare prima di ogni release.
 */
export type CoachClub = { name: string; country: string; flag: string; from: number; to: number | null; national?: boolean };
export type CoachPath = { id: string; name: string; clubs: CoachClub[] };

const IT = { country: 'Italy', flag: '🇮🇹' } as const;
const EN = { country: 'England', flag: '🇬🇧' } as const;
const ES = { country: 'Spain', flag: '🇪🇸' } as const;
const DE = { country: 'Germany', flag: '🇩🇪' } as const;
const FR = { country: 'France', flag: '🇫🇷' } as const;
const PT = { country: 'Portugal', flag: '🇵🇹' } as const;
const NL = { country: 'Netherlands', flag: '🇳🇱' } as const;
const CN = { country: 'China', flag: '🇨🇳' } as const;
const GR = { country: 'Greece', flag: '🇬🇷' } as const;
const RU = { country: 'Russia', flag: '🇷🇺' } as const;
const BR = { country: 'Brazil', flag: '🇧🇷' } as const;
const US = { country: 'USA', flag: '🇺🇸' } as const;
const SA = { country: 'Saudi Arabia', flag: '🇸🇦' } as const;

export const coachPaths: CoachPath[] = [
  { id: 'ancelotti', name: 'Carlo Ancelotti', clubs: [
    { name: 'Reggiana', ...IT, from: 1995, to: 1996 }, { name: 'Parma', ...IT, from: 1996, to: 1998 }, { name: 'Juventus', ...IT, from: 1999, to: 2001 },
    { name: 'AC Milan', ...IT, from: 2001, to: 2009 }, { name: 'Chelsea', ...EN, from: 2009, to: 2011 }, { name: 'Paris Saint-Germain', ...FR, from: 2011, to: 2013 },
    { name: 'Real Madrid', ...ES, from: 2013, to: 2015 }, { name: 'Bayern Munich', ...DE, from: 2016, to: 2017 }, { name: 'Napoli', ...IT, from: 2018, to: 2019 },
    { name: 'Everton', ...EN, from: 2019, to: 2021 }, { name: 'Real Madrid', ...ES, from: 2021, to: 2025 }, { name: 'Brazil', ...BR, from: 2025, to: null, national: true },
  ] },
  { id: 'mourinho', name: 'José Mourinho', clubs: [
    { name: 'Benfica', ...PT, from: 2000, to: 2000 }, { name: 'União de Leiria', ...PT, from: 2001, to: 2002 }, { name: 'Porto', ...PT, from: 2002, to: 2004 },
    { name: 'Chelsea', ...EN, from: 2004, to: 2007 }, { name: 'Inter', ...IT, from: 2008, to: 2010 }, { name: 'Real Madrid', ...ES, from: 2010, to: 2013 },
    { name: 'Chelsea', ...EN, from: 2013, to: 2015 }, { name: 'Manchester United', ...EN, from: 2016, to: 2018 }, { name: 'Tottenham Hotspur', ...EN, from: 2019, to: 2021 },
    { name: 'Roma', ...IT, from: 2021, to: 2024 }, { name: 'Fenerbahçe', country: 'Turkey', flag: '🇹🇷', from: 2024, to: 2025 }, { name: 'Benfica', ...PT, from: 2025, to: 2026 },
    { name: 'Real Madrid', ...ES, from: 2026, to: null },
  ] },
  { id: 'guardiola', name: 'Pep Guardiola', clubs: [
    { name: 'Barcelona', ...ES, from: 2008, to: 2012 }, { name: 'Bayern Munich', ...DE, from: 2013, to: 2016 }, { name: 'Manchester City', ...EN, from: 2016, to: 2026 },
  ] },
  { id: 'klopp', name: 'Jürgen Klopp', clubs: [
    { name: 'Mainz 05', ...DE, from: 2001, to: 2008 }, { name: 'Borussia Dortmund', ...DE, from: 2008, to: 2015 }, { name: 'Liverpool', ...EN, from: 2015, to: 2024 },
    { name: 'Germany', ...DE, from: 2026, to: null, national: true },
  ] },
  { id: 'conte', name: 'Antonio Conte', clubs: [
    { name: 'Arezzo', ...IT, from: 2006, to: 2007 }, { name: 'Bari', ...IT, from: 2007, to: 2009 }, { name: 'Atalanta', ...IT, from: 2009, to: 2010 },
    { name: 'Siena', ...IT, from: 2010, to: 2011 }, { name: 'Juventus', ...IT, from: 2011, to: 2014 }, { name: 'Italy', ...IT, from: 2014, to: 2016, national: true },
    { name: 'Chelsea', ...EN, from: 2016, to: 2018 }, { name: 'Inter', ...IT, from: 2019, to: 2021 }, { name: 'Tottenham Hotspur', ...EN, from: 2021, to: 2023 },
    { name: 'Napoli', ...IT, from: 2024, to: 2026 },
  ] },
  { id: 'lippi', name: 'Marcello Lippi', clubs: [
    { name: 'Pontedera', ...IT, from: 1985, to: 1986 }, { name: 'Siena', ...IT, from: 1986, to: 1987 }, { name: 'Pistoiese', ...IT, from: 1987, to: 1988 },
    { name: 'Carrarese', ...IT, from: 1988, to: 1989 }, { name: 'Cesena', ...IT, from: 1989, to: 1991 }, { name: 'Lucchese', ...IT, from: 1991, to: 1992 },
    { name: 'Atalanta', ...IT, from: 1992, to: 1993 }, { name: 'Napoli', ...IT, from: 1993, to: 1994 }, { name: 'Juventus', ...IT, from: 1994, to: 1999 },
    { name: 'Inter', ...IT, from: 1999, to: 2000 }, { name: 'Juventus', ...IT, from: 2001, to: 2004 }, { name: 'Italy', ...IT, from: 2004, to: 2006, national: true },
    { name: 'Italy', ...IT, from: 2008, to: 2010, national: true }, { name: 'Guangzhou Evergrande', ...CN, from: 2012, to: 2014 }, { name: 'China', ...CN, from: 2016, to: 2019, national: true },
  ] },
  { id: 'capello', name: 'Fabio Capello', clubs: [
    { name: 'AC Milan', ...IT, from: 1991, to: 1996 }, { name: 'Real Madrid', ...ES, from: 1996, to: 1997 }, { name: 'AC Milan', ...IT, from: 1997, to: 1998 },
    { name: 'Roma', ...IT, from: 1999, to: 2004 }, { name: 'Juventus', ...IT, from: 2004, to: 2006 }, { name: 'Real Madrid', ...ES, from: 2006, to: 2007 },
    { name: 'England', ...EN, from: 2007, to: 2012, national: true }, { name: 'Russia', ...RU, from: 2012, to: 2015, national: true }, { name: 'Jiangsu Suning', ...CN, from: 2017, to: 2018 },
  ] },
  { id: 'wenger', name: 'Arsène Wenger', clubs: [
    { name: 'Nancy', ...FR, from: 1984, to: 1987 }, { name: 'Monaco', ...FR, from: 1987, to: 1994 }, { name: 'Nagoya Grampus Eight', country: 'Japan', flag: '🇯🇵', from: 1995, to: 1996 },
    { name: 'Arsenal', ...EN, from: 1996, to: 2018 },
  ] },
  { id: 'ferguson', name: 'Alex Ferguson', clubs: [
    { name: 'East Stirlingshire', country: 'Scotland', flag: '🇬🇧', from: 1974, to: 1974 }, { name: 'St Mirren', country: 'Scotland', flag: '🇬🇧', from: 1974, to: 1978 },
    { name: 'Aberdeen', country: 'Scotland', flag: '🇬🇧', from: 1978, to: 1986 }, { name: 'Scotland', country: 'Scotland', flag: '🇬🇧', from: 1985, to: 1986, national: true },
    { name: 'Manchester United', ...EN, from: 1986, to: 2013 },
  ] },
  { id: 'benitez', name: 'Rafael Benítez', clubs: [
    { name: 'Valladolid', ...ES, from: 1995, to: 1996 }, { name: 'Osasuna', ...ES, from: 1996, to: 1996 }, { name: 'Extremadura', ...ES, from: 1997, to: 1999 },
    { name: 'Tenerife', ...ES, from: 2000, to: 2001 }, { name: 'Valencia', ...ES, from: 2001, to: 2004 }, { name: 'Liverpool', ...EN, from: 2004, to: 2010 },
    { name: 'Inter', ...IT, from: 2010, to: 2010 }, { name: 'Chelsea', ...EN, from: 2012, to: 2013 }, { name: 'Napoli', ...IT, from: 2013, to: 2015 },
    { name: 'Real Madrid', ...ES, from: 2015, to: 2016 }, { name: 'Newcastle United', ...EN, from: 2016, to: 2019 }, { name: 'Dalian Professional', ...CN, from: 2019, to: 2021 },
    { name: 'Everton', ...EN, from: 2021, to: 2022 }, { name: 'Celta Vigo', ...ES, from: 2023, to: 2024 }, { name: 'Panathinaikos', ...GR, from: 2025, to: 2026 },
  ] },
  { id: 'mancini', name: 'Roberto Mancini', clubs: [
    { name: 'Fiorentina', ...IT, from: 2001, to: 2002 }, { name: 'Lazio', ...IT, from: 2002, to: 2004 }, { name: 'Inter', ...IT, from: 2004, to: 2008 },
    { name: 'Manchester City', ...EN, from: 2009, to: 2013 }, { name: 'Galatasaray', country: 'Turkey', flag: '🇹🇷', from: 2013, to: 2014 }, { name: 'Inter', ...IT, from: 2014, to: 2016 },
    { name: 'Zenit Saint Petersburg', ...RU, from: 2017, to: 2018 }, { name: 'Italy', ...IT, from: 2018, to: 2023, national: true }, { name: 'Saudi Arabia', ...SA, from: 2023, to: 2024, national: true },
    { name: 'Al-Sadd', country: 'Qatar', flag: '🇶🇦', from: 2025, to: 2026 }, { name: 'Italy', ...IT, from: 2026, to: null, national: true },
  ] },
  { id: 'luis-enrique', name: 'Luis Enrique', clubs: [
    { name: 'Roma', ...IT, from: 2011, to: 2012 }, { name: 'Celta Vigo', ...ES, from: 2013, to: 2014 }, { name: 'Barcelona', ...ES, from: 2014, to: 2017 },
    { name: 'Spain', ...ES, from: 2018, to: 2022, national: true }, { name: 'Paris Saint-Germain', ...FR, from: 2023, to: null },
  ] },
  { id: 'simeone', name: 'Diego Simeone', clubs: [
    { name: 'Racing Club', country: 'Argentina', flag: '🇦🇷', from: 2006, to: 2006 }, { name: 'Estudiantes', country: 'Argentina', flag: '🇦🇷', from: 2006, to: 2007 },
    { name: 'River Plate', country: 'Argentina', flag: '🇦🇷', from: 2007, to: 2008 }, { name: 'San Lorenzo', country: 'Argentina', flag: '🇦🇷', from: 2009, to: 2010 },
    { name: 'Catania', ...IT, from: 2011, to: 2011 }, { name: 'Racing Club', country: 'Argentina', flag: '🇦🇷', from: 2011, to: 2011 }, { name: 'Atlético Madrid', ...ES, from: 2011, to: null },
  ] },
  { id: 'tuchel', name: 'Thomas Tuchel', clubs: [
    { name: 'Mainz 05', ...DE, from: 2009, to: 2014 }, { name: 'Borussia Dortmund', ...DE, from: 2015, to: 2017 }, { name: 'Paris Saint-Germain', ...FR, from: 2018, to: 2020 },
    { name: 'Chelsea', ...EN, from: 2021, to: 2022 }, { name: 'Bayern Munich', ...DE, from: 2023, to: 2024 }, { name: 'England', ...EN, from: 2025, to: null, national: true },
  ] },
  { id: 'allegri', name: 'Massimiliano Allegri', clubs: [
    { name: 'Aglianese', ...IT, from: 2003, to: 2004 }, { name: 'SPAL', ...IT, from: 2004, to: 2005 }, { name: 'Grosseto', ...IT, from: 2005, to: 2006 },
    { name: 'Sassuolo', ...IT, from: 2007, to: 2008 }, { name: 'Cagliari', ...IT, from: 2008, to: 2010 }, { name: 'AC Milan', ...IT, from: 2010, to: 2014 },
    { name: 'Juventus', ...IT, from: 2014, to: 2019 }, { name: 'Juventus', ...IT, from: 2021, to: 2024 }, { name: 'AC Milan', ...IT, from: 2025, to: 2026 },
    { name: 'Napoli', ...IT, from: 2026, to: null },
  ] },
  { id: 'emery', name: 'Unai Emery', clubs: [
    { name: 'Lorca Deportiva', ...ES, from: 2004, to: 2006 }, { name: 'Almería', ...ES, from: 2006, to: 2008 }, { name: 'Valencia', ...ES, from: 2008, to: 2012 },
    { name: 'Spartak Moscow', ...RU, from: 2012, to: 2012 }, { name: 'Sevilla', ...ES, from: 2013, to: 2016 }, { name: 'Paris Saint-Germain', ...FR, from: 2016, to: 2018 },
    { name: 'Arsenal', ...EN, from: 2018, to: 2019 }, { name: 'Villarreal', ...ES, from: 2020, to: 2022 }, { name: 'Aston Villa', ...EN, from: 2022, to: null },
  ] },
  { id: 'del-bosque', name: 'Vicente del Bosque', clubs: [
    { name: 'Real Madrid', ...ES, from: 1999, to: 2003 }, { name: 'Beşiktaş', country: 'Turkey', flag: '🇹🇷', from: 2004, to: 2005 }, { name: 'Spain', ...ES, from: 2008, to: 2016, national: true },
  ] },
  { id: 'van-gaal', name: 'Louis van Gaal', clubs: [
    { name: 'Ajax', ...NL, from: 1991, to: 1997 }, { name: 'Barcelona', ...ES, from: 1997, to: 2000 }, { name: 'Netherlands', ...NL, from: 2000, to: 2001, national: true },
    { name: 'Barcelona', ...ES, from: 2002, to: 2003 }, { name: 'AZ', ...NL, from: 2005, to: 2009 }, { name: 'Bayern Munich', ...DE, from: 2009, to: 2011 },
    { name: 'Netherlands', ...NL, from: 2012, to: 2014, national: true }, { name: 'Manchester United', ...EN, from: 2014, to: 2016 }, { name: 'Netherlands', ...NL, from: 2021, to: 2022, national: true },
  ] },
  { id: 'deschamps', name: 'Didier Deschamps', clubs: [
    { name: 'Monaco', ...FR, from: 2001, to: 2005 }, { name: 'Juventus', ...IT, from: 2006, to: 2007 }, { name: 'Marseille', ...FR, from: 2009, to: 2012 },
    { name: 'France', ...FR, from: 2012, to: 2026, national: true },
  ] },
  { id: 'pochettino', name: 'Mauricio Pochettino', clubs: [
    { name: 'Espanyol', ...ES, from: 2009, to: 2012 }, { name: 'Southampton', ...EN, from: 2013, to: 2014 }, { name: 'Tottenham Hotspur', ...EN, from: 2014, to: 2019 },
    { name: 'Paris Saint-Germain', ...FR, from: 2021, to: 2022 }, { name: 'Chelsea', ...EN, from: 2023, to: 2024 }, { name: 'USA', ...US, from: 2024, to: null, national: true },
  ] },
  { id: 'flick', name: 'Hansi Flick', clubs: [
    { name: 'Bayern Munich', ...DE, from: 2019, to: 2021 }, { name: 'Germany', ...DE, from: 2021, to: 2023, national: true }, { name: 'Barcelona', ...ES, from: 2024, to: null },
  ] },
];
