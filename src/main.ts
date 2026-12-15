import './ui/style.css';
import { start } from './ui/app';
import { showGallery } from './ui/gallery';

if (window.location.hash === '#gallery') void showGallery();
else void start();
