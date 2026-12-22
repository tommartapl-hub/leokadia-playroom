import { ANIMALS } from '../../content/content';
import { deckActivity } from './deck';

deckActivity({ id: 'animals', key: 't_animals', art: 'animals/cow', a: '#a6ef6a', b: '#2fb862', s: '#18884a', items: ANIMALS, say: it => 'a_' + it.id, where: it => 'where_' + it.id });
