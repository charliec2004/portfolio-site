// Loaded on demand when the client needs the graph and the Worker's live
// snapshot is unavailable, such as on the GitHub Pages host.
import contributions from '../data/contributions.json';
import { renderContributionGraph } from './contributions';

export default renderContributionGraph(contributions);
