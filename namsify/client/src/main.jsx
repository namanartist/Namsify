import React from 'react';
import ReactDOM from 'react-dom/client';
import NamsifyRoutes from './Routes.jsx';
import './index.css';

class AppErrorBoundary extends React.Component {
  constructor(props){super(props);this.state={failed:false}}
  static getDerivedStateFromError(){return {failed:true}}
  componentDidCatch(error){console.error('Namsify rendering error',error)}
  render(){if(!this.state.failed)return this.props.children;return <div style={{minHeight:'100dvh',display:'grid',placeItems:'center',padding:24,background:'#000',color:'#fff',fontFamily:'system-ui'}}><div style={{maxWidth:440}}><h1>Something went wrong.</h1><p>Reload the app to try again. Your library has not been deleted.</p><button style={{marginTop:16,padding:'12px 20px',background:'#ff5277',color:'#111',border:0,borderRadius:20,fontWeight:700,cursor:'pointer'}} onClick={()=>window.location.reload()}>Reload Namsify</button></div></div>}
}
ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <AppErrorBoundary><NamsifyRoutes /></AppErrorBoundary>
  </React.StrictMode>
);

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(error => console.warn('Offline launch unavailable', error));
  });
}
