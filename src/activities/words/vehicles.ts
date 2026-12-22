import { VEHICLES } from '../../content/content';
import { deckActivity } from './deck';

deckActivity({ id: 'vehicles', key: 't_vehicles', art: '1f697', a: '#ffb3c1', b: '#ff5577', s: '#c4194a', items: VEHICLES, say: it => 'v_' + it.id, where: it => 'where_v_' + it.id });
