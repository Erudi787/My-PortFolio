import WeatherCanvas from '@/scene-core/weather/WeatherCanvas';
import './cafe.css';

// The view from the window seat. Server-rendered layers, back to front; the CSS
// in cafe.css switches them by the scene attributes on <html>. Only the particle
// canvas is client code. `children` sit in front of the hills, behind the
// weather and the glass (the video store puts its alley wall there).
export default function CafeWindow({ children }: { children?: React.ReactNode }) {
  return (
    <div className="cafe-window" aria-hidden="true">
      <div className="cafe-stars" />
      <div className="cafe-meteor" />
      <div className="cafe-meteor" />
      <div className="cafe-meteor" />
      <div className="cafe-sun" />
      <div className="cafe-moon" />
      <div className="cafe-cloud" />
      <div className="cafe-cloud" />
      <div className="cafe-cloud" />
      <svg className="cafe-hills" viewBox="0 0 1200 200" preserveAspectRatio="none">
        <path d="M0 200V120L120 70l140 60 160-80 180 90 150-60 170 70 140-50 140 60v50z" />
      </svg>
      {children}
      <div className="cafe-fog" />
      <div className="cafe-dim" />
      <div className="cafe-tint" />
      <WeatherCanvas />
      <div className="cafe-drops" />
      <div className="cafe-frost" />
      <div className="cafe-glass" />
    </div>
  );
}
