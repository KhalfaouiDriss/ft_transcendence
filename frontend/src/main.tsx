import React from 'react';
import ReactDOM from 'react-dom/client';
import { App } from './app/App';
import './styles/index.css';
//ReactDom helps to render the app component to the root element
//.createRoot is used to create a root element
//.render is used to render the app component to the root element
// ! tells the typescript compiler that the element is not null
//React.StrictMode is used to wrap the app component to enable strict mode that helps to detect potential problems in the application
//App is the main component of the application
ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
