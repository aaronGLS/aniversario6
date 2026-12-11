import './styles/tokens.css';
import './styles/base.css';
import './styles/experience.css';
import './styles/journey.css';
import './styles/reduced.css';
import { mountExperience } from './core/controller.js';

const dispose = mountExperience();
import.meta.hot?.dispose(dispose);
