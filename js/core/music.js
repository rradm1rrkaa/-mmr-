import { audio, tone } from './audio.js';

/**
 * A small tracker. Tracks are strings of notes: name + octave, ':n' is the length in sixteenths, '+' makes a chord, '.' is a rest.
 * Tunes are either written for the game or belong to the public domain (named in `from`).
 */
const SONGS = {
  title: { from: '«В лесу родилась ёлочка», Л. Бекман, 1905', bpm: 84, l: 4, tracks: [
    ['box', 0.13, 'E5 E5 D5 E5 | C5 G4 G4 G4 | E5 E5 F5 D5 | G5:12 G4 | A4 A4 F5 F5 | E5 D5 C5 G4 | E5 E5 D5 E5 | C5:12 G4'],
    ['pad', 0.05, 'A3+C4+E4+G4:16 | F3+A3+C4+E4:16 | D3+F3+A3+C4:8 G3+B3+D4+F4:8 | C3+G3+C4+E4:16 | F3+A3+C4+E4:16 | A3+C4+E4+G4:16 | ' +
      'F3+A3+C4:8 G3+B3+D4:8 | C3+G3+C4+E4:16'],
    ['bass', 0.13, 'A2:8 E3:8 | F2:8 C3:8 | D2:8 G2:8 | C2:8 G2:8 | F2:8 C3:8 | A2:8 E3:8 | F2:8 G2:8 | C2:8 G2:8'],
    ['box', 0.05, '.:2 E6:2 .:2 A5:2 .:2 C6:2 .:2 G5:2 | .:2 C6:2 .:2 F5:2 .:2 A5:2 .:2 E5:2 | .:2 F5:2 .:2 A5:2 .:2 B5:2 .:2 D6:2 | ' +
      '.:2 E6:2 .:2 G5:2 .:2 C6:2 .:2 G5:2']], drums: ['b...b...b...b...'] },
  home: { from: 'своя', bpm: 76, l: 4, tracks: [
    ['pluck', 0.13, 'F#5:6 E5:2 D5:8 | B4:6 D5:2 A4:8 | G4 B4 D5 F#5 | E5:12 C#5 | D5:6 F#5:2 A5:8 | F#5:6 D5:2 B4:8 | G4 B4 E5 D5 | ' +
      'C#5:8 A4:8'],
    ['pad', 0.045, 'D3+A3+C#4+F#4:16 | B2+F#3+A3+D4:16 | G2+D3+F#3+B3:16 | A2+E3+G3+C#4:16'],
    ['bass', 0.12, 'D2:12 A2:4 | B1:12 F#2:4 | G1:12 D2:4 | A1:12 E2:4']], drums: ['k.......s.......', '..h...h...h...h.'] },
  town: { from: 'Jingle Bells, Дж. Пирпонт, 1857', bpm: 98, l: 4, tracks: [
    ['pluck', 0.12, 'A4 A4 A4:8 | A4 A4 A4:8 | A4 C5 F4:6 G4:2 | A4:16 | A#4 A#4 A#4:6 A#4:2 | A#4 A4 A4 A4:2 A4:2 | A4 G4 G4 A4 | ' +
      'G4:8 C5:8 | A4 A4 A4:8 | A4 A4 A4:8 | A4 C5 F4:6 G4:2 | A4:16 | A#4 A#4 A#4:6 A#4:2 | A#4 A4 A4 A4:2 A4:2 | C5 C5 A#4 G4 | F4:16'],
    ['pad', 0.04, 'F3+A3+C4+E4:16 | D3+A3+C4+F4:16 | A#2+F3+A3+D4:16 | F3+A3+C4:16 | A#2+F3+A#3+D4:16 | F3+A3+C4:16 | G2+F3+B3+D4:16 | ' +
      'C3+G3+A#3+E4:16'],
    ['bass', 0.13, 'F2:6 C3:2 F2:8 | D2:6 A2:2 D2:8 | A#1:6 F2:2 A#1:8 | F2:6 C3:2 F2:8 | A#1:6 F2:2 A#1:8 | F2:6 C3:2 F2:8 | G1:6 ' +
      'D2:2 G1:8 | C2:6 G2:2 C2:8']], drums: ['k..k..k.k..k..k.', '....s.......s...', 'b.b.b.b.b.b.b.b.'] },
  forest: { from: 'своя', bpm: 70, l: 4, tracks: [
    ['flute', 0.09, 'B4:12 D5 | E5:16 | G5:8 F#5 D5 | E5:16 | .:16 | B5:8 A5:4 G5:4 | F#5:8 D5:8 | E5:16'],
    ['pad', 0.05, 'E3+B3+D4+F#4:32 | C3+G3+B3+E4:32 | A2+E3+G3+C4:32 | B2+F#3+A3+E4:32'],
    ['box', 0.045, 'E5:2 .:4 B5:2 .:4 G5:2 .:2 | D5:2 .:6 F#5:2 .:6 | C5:2 .:4 G5:2 .:4 E5:2 .:2 | B4:2 .:6 D5:2 .:6'],
    ['bass', 0.1, 'E2:32 | C2:32 | A1:32 | B1:32']], drums: ['b.......b.......'] },
  cave: { from: 'своя', bpm: 62, l: 4, tracks: [
    ['box', 0.1, 'A5:6 E5:6 C5 | B4:16 | G5:6 D5:6 B4 | A4:16 | F5:6 C5:6 A4 | E5:12 G5 | E5:6 B4:6 G4 | A4:16'],
    ['pad', 0.055, 'A2+E3+B3+C4:32 | G2+D3+A3+B3:32 | F2+C3+G3+A3:32 | E2+B2+F#3+G3:32']], drums: [] },
  mine: { from: '«В пещере горного короля», Э. Григ, 1875', bpm: 92, l: 2, tracks: [
    ['pizz', 0.2, 'B2 C#3 D3 E3 F#3 D3 F#3:4 | F3 C#3 F3:4 E3 C3 E3:4 | B2 C#3 D3 E3 F#3 D3 F#3 B3 | A3 F#3 D3 F#3 A3:8 | F#3 G#3 A#3 ' +
      'B3 C#4 A#3 C#4:4 | D4 A#3 D4:4 C#4 A#3 C#4:4 | F#3 G#3 A#3 B3 C#4 A#3 C#4:4 | D4 A#3 D4:4 C#4:8'],
    ['bass', 0.12, 'B1:8 F#1:8 | B1:8 F#1:8 | B1:8 F#1:8 | D2:8 D2:8 | F#1:8 C#2:8 | F#1:8 C#2:8 | F#1:8 C#2:8 | F#1:16']],
      drums: ['k.......k.......', 't...t...t...t...'] },
  troll: { from: '«В пещере горного короля», Э. Григ, 1875', bpm: 152, l: 2, tracks: [
    ['lead', 0.075, 'B4 C#5 D5 E5 F#5 D5 F#5:4 | F5 C#5 F5:4 E5 C5 E5:4 | B4 C#5 D5 E5 F#5 D5 F#5 B5 | A5 F#5 D5 F#5 A5:8 | F#4 G#4 ' +
      'A#4 B4 C#5 A#4 C#5:4 | D5 A#4 D5:4 C#5 A#4 C#5:4 | F#4 G#4 A#4 B4 C#5 A#4 C#5:4 | D5 A#4 D5:4 C#5:8'],
    ['pizz', 0.16, 'B2 C#3 D3 E3 F#3 D3 F#3:4 | F3 C#3 F3:4 E3 C3 E3:4 | B2 C#3 D3 E3 F#3 D3 F#3 B3 | A3 F#3 D3 F#3 A3:8 | F#3 G#3 A#3 ' +
      'B3 C#4 A#3 C#4:4 | D4 A#3 D4:4 C#4 A#3 C#4:4 | F#3 G#3 A#3 B3 C#4 A#3 C#4:4 | D4 A#3 D4:4 C#4:8'],
    ['bass', 0.16, 'B1 B1 B1 B1 F#1 F#1 F#1 F#1 | B1 B1 B1 B1 F#1 F#1 F#1 F#1 | B1 B1 B1 B1 F#1 F#1 F#1 F#1 | D2 D2 D2 D2 D2 D2 D2 D2 ' +
      '| F#1 F#1 F#1 F#1 C#2 C#2 C#2 C#2 | F#1 F#1 F#1 F#1 C#2 C#2 C#2 C#2 | F#1 F#1 F#1 F#1 C#2 C#2 C#2 C#2 | F#1 F#1 F#1 F#1 F#1:8']],
      drums: ['k...k...k...k...', '....s.......s..s', 'h.h.h.h.h.h.h.h.'] },
  archive: { from: 'своя', bpm: 66, l: 4, tracks: [
    ['organ', 0.045, 'D4:8 F4:8 | E4:8 C#4:8 | D4:8 A#3:8 | A3:16'], ['bass', 0.1, 'D2:16 | A1:16 | G1:16 | A1:16'], ['pizz', 0.07,
      '.:8 A4:2 .:6 | .:4 G4:2 .:10 | .:8 D5:2 .:6 | .:4 E4:2 C#4:2 .:8']], drums: ['t.......t.......'] },
  doc: { from: 'Токката ре минор, И. С. Бах', bpm: 140, l: 2, tracks: [
    ['organ', 0.075, 'A5:1 G5:1 A5:10 .:4 | G5:1 F5:1 E5:1 D5:1 C#5:4 D5:8 | A4:1 G4:1 A4:10 .:4 | E4 F4 C#4:4 D4:8 | D5 A4 F4 A4 D5 ' +
      'F5 A5 F5 | G5 D5 A#4 D5 G5 A#5 D6 A#5 | C#5 A4 E4 A4 C#5 E5 G5 E5 | D5 A4 F4 A4 D5:8'],
    ['bass', 0.16, 'D2 D2 D2 D2 D2 D2 D2 D2 | D2 D2 D2 D2 A1 A1 A1 A1 | D2 D2 D2 D2 D2 D2 D2 D2 | A1 A1 A1 A1 D2 D2 D2 D2 | D2 D2 D2 ' +
      'D2 F2 F2 F2 F2 | G2 G2 G2 G2 A#1 A#1 A#1 A#1 | A1 A1 A1 A1 A1 A1 A1 A1 | D2 D2 D2 D2 D2:8']], drums: ['k.....k.k.......',
      '....s.......s...', 'h.h.h.h.h.h.h.h.'] },
  trex: { from: 'своя', bpm: 172, l: 2, tracks: [
    ['chip', 0.055, 'C5 E5 G5 C6 G5 E5 C5 E5 | A4 C5 E5 A5 E5 C5 A4 C5 | F4 A4 C5 F5 C5 A4 F4 A4 | G4 B4 D5 G5 D5 B4 G4 B4 | C6:1 .:1 ' +
      'C6 B5 C6 D6:4 G5:4 | A5:1 .:1 A5 G5 A5 C6:4 E5:4 | F5 A5 C6 A5 F5 A5 D6:4 | B5 G5 D5 G5 B5:8'],
    ['bass', 0.13, 'C2 C3 C2 C3 C2 C3 C2 C3 | A1 A2 A1 A2 A1 A2 A1 A2 | F1 F2 F1 F2 F1 F2 F1 F2 | G1 G2 G1 G2 G1 G2 G1 G2']],
      drums: ['k...k...k...k...', '....s.......s...', 'hhhhhhhhhhhhhhhh'] },
  house: { from: 'Танец Феи Драже, П. Чайковский, 1892', bpm: 72, l: 2, tracks: [
    ['box', 0.13, 'G5 F#5 D#5 E5 | D5:1 D5:1 D5 C#5:1 C#5:1 C#5 | C5:1 C5:1 C5 B4 E5 | C5 E5 B4:4 | G4 F#4 C5 B4 | G5:1 G5:1 G5 F#5:1 ' +
      'F#5:1 F#5 | E5:1 E5:1 E5 D#5 F#5 | E5 F#5 D#5:4'],
    ['pizz', 0.09, 'E3 . B3 . | E3 . A#3 . | A2 . E3 . | G2 . F#3 . | E3 . B3 . | E3 . A3 . | F#2 . C4 . | B2 . B3 .'],
    ['pizz', 0.07, '. G3+E4 . G3+E4 | . G3+C#4 . G3+C#4 | . E3+C4 . E3+C4 | . G3+B3 . D#4 | . G3+E4 . G3+E4 | . A3+C4 . A3+C4 | . ' +
      'A3+C4 . D#4 | . F#4 . F#4']], drums: [], heat: ['k...k...', '..s...s.', 'hhhhhhhh'] },
  cellar: { from: '«Тихая ночь», Ф. Грубер, 1818', bpm: 66, l: 2, tracks: [
    ['box', 0.12, 'G4:3 A4:1 G4 E4:6 | G4:3 A4:1 G4 E4:6 | D5:4 D5 B4:6 | C5:4 C5 G4:6 | A4:4 A4 C5:3 B4:1 A4 | G4:3 A4:1 G4 E4:6 | ' +
      'A4:4 A4 C5:3 B4:1 A4 | G4:3 A4:1 G4 E4:6 | D5:4 D5 F5:3 D5:1 B4 | C5:6 E5:6 | C5:3 G4:1 E4 G4:3 F4:1 D4 | C4:12'],
    ['pad', 0.05, 'C3+G3+E4:24 | G2+D3+F3+B3:12 C3+G3+E4:12 | F2+C3+A3:12 C3+G3+E4:12 | F2+C3+A3:12 C3+G3+E4:12 | G2+D3+F3+B3:12 ' +
      'A2+E3+C4:12 | G2+D3+B3:12 C3+G3+E4:12']], drums: [] },
  tower: { from: '«Щедрик», Н. Леонтович, 1916', bpm: 118, l: 2, tracks: [
    ['box', 0.1, 'A#4:4 A4 A#4 G4:4 | A#4:4 A4 A#4 G4:4 | A#4:4 A4 A#4 G4:4 | A#4:4 A4 A#4 G4:4'],
    ['pad', 0.045, 'G3+D4:12 | F3+D4:12 | D#3+C4:12 | D3+A#3:12'], ['bass', 0.12,
      'G2:12 | F2:12 | D#2:12 | D2:12 | G2:12 | F2:12 | D#2:12 | D2:6 D3:6'],
    ['pizz', 0.08, '.:48 | D5:4 D5 D5 C5 A#4 | A4:4 A4 A4 G4:4 | G4:4 G4 A4 A#4 C5 | D5:12']], drums: ['t...t...t...'] },
  final: { from: '«Щедрик», Н. Леонтович, 1916', bpm: 196, l: 2, tracks: [
    ['str', 0.075, 'A#4:4 A4 A#4 G4:4 | A#4:4 A4 A#4 G4:4 | A#4:4 A4 A#4 G4:4 | A#4:4 A4 A#4 G4:4 | A#5:4 A5 A#5 G5:4 | A#5:4 A5 A#5 ' +
      'G5:4 | A#5:4 A5 A#5 G5:4 | A#5:4 A5 A#5 G5:4'],
    ['lead', 0.05, '.:48 | D6:4 D6 D6 C6 A#5 | A5:4 A5 A5 G5:4 | G5 A5 A#5 C6 D6 G5 | A5 C6 A#5:8 | D5:12 | F5:12 | G5 A5 A#5 C6 D6 ' +
      'D#6 | D6:12'],
    ['bass', 0.17, 'G1 G1 G1 G1 G1 G1 | F1 F1 F1 F1 F1 F1 | D#1 D#1 D#1 D#1 D#1 D#1 | D1 D1 D1 D1 D1 D1'], ['pad', 0.04,
      'G3+D4+G4:12 | F3+D4+A4:12 | D#3+C4+G4:12 | D3+A#3+F#4:12']], drums: ['k.....k.....', '....s.....s.', 'h.h.h.h.h.h.'] },
  runner: { from: 'Deck the Halls, валлийская, XVI век', bpm: 166, l: 4, tracks: [
    ['chip', 0.055, 'G5:6 F5:2 E5 D5 | C5 D5 E5 C5 | D5:2 E5:2 F5:2 D5:2 E5:6 D5:2 | C5 B4 C5:8 | G5:6 F5:2 E5 D5 | C5 D5 E5 C5 | D5:2 ' +
      'E5:2 F5:2 D5:2 E5:6 D5:2 | C5 B4 C5:8 | D5:6 E5:2 F5 D5 | E5:6 F5:2 G5 D5 | E5:2 F#5:2 G5 A5:2 B5:2 C6 | B5 A5 G5:8 | G5:6 F5:2 ' +
      'E5 D5 | C5 D5 E5 C5 | A5:2 A5:2 A5:2 A5:2 G5:6 F5:2 | E5 D5 C5:8'],
    ['pluck', 0.08, 'C4:2 G4:2 E4:2 G4:2 C4:2 G4:2 E4:2 G4:2 | C4:2 G4:2 E4:2 G4:2 A3:2 E4:2 C4:2 E4:2 | G3:2 D4:2 B3:2 D4:2 C4:2 G4:2 ' +
      'E4:2 G4:2 | F3:2 A3:2 G3:2 B3:2 C4:2 G4:2 E4:2 G4:2'],
    ['bass', 0.15, 'C2:2 C3:2 C2:2 C3:2 C2:2 C3:2 C2:2 C3:2 | C2:2 C3:2 C2:2 C3:2 A1:2 A2:2 A1:2 A2:2 | G1:2 G2:2 G1:2 G2:2 C2:2 C3:2 ' +
      'C2:2 C3:2 | F1:2 F2:2 G1:2 G2:2 C2:2 C3:2 C2:2 C3:2']], drums: ['k...k...k...k...', '....s.......s...', 'b.b.b.b.b.b.b.b.'] },
  claw: { from: 'своя', bpm: 120, l: 2, tracks: [
    ['chip', 0.05, 'E5 G5 .:2 E5 D5 C5 .:2 | A4 C5 .:2 A4 G4 E4 .:2 | F4 A4 C5 E5 D5:4 B4:4 | C5:6 .:10'], ['pluck', 0.09,
      'C4 E4 G4 B4 G4 E4 C4 E4 | A3 C4 E4 G4 E4 C4 A3 C4 | F3 A3 C4 E4 G3 B3 D4 F4 | C4 E4 G4 E4 C4:8'], ['bass', 0.13,
      'C2:6 G2:2 C2:8 | A1:6 E2:2 A1:8 | F1:8 G1:8 | C2:8 G1:8']], drums: ['k..k....k..k....', '....s.......s...', 'h.hhh.h.h.hhh.h.'] },
  gym: { from: 'своя', bpm: 128, l: 2, tracks: [
    ['cow', 0.07, 'E4:3 E4:3 G4 E4 D4 B3:4 | E4:3 E4:3 G4 A4 G4 E4:4 | E4:3 E4:3 G4 E4 D4 B3:4 | D4:3 D4:3 E4 D4 B3 A3:4'], ['bass', 0.2,
      'E1:6 E1:4 E1:6 | C1:6 C1:4 C1:6 | A1:6 A1:4 A1:6 | B1:6 B1:4 B1:6']], drums: ['k..k..k...k.k...', '....c.......c...',
      'h.h.h.hhh.h.h.hh'] },
  arena: { from: 'We Wish You a Merry Christmas, XVI век', bpm: 178, l: 4, tracks: [
    ['chip', 0.055, 'C5 C5:2 D5:2 C5:2 B4:2 | A4 A4 A4 | D5 D5:2 E5:2 D5:2 C5:2 | B4 G4 G4 | E5 E5:2 F5:2 E5:2 D5:2 | C5 A4 G4:2 G4:2 ' +
      '| A4 D5 B4 | C5:8 G4'], ['bass', 0.16, 'C2 G2 G2 | F1 C2 C2 | D2 A2 A2 | G1 D2 D2 | E2 B2 B2 | A1 E2 E2 | F1 F2 G1 | C2 G2 C2'],
      ['pluck', 0.06, '. E4+G4 E4+G4 | . C4+F4 C4+F4 | . D4+F#4 D4+F#4 | . D4+G4 D4+G4 | . E4+G#4 E4+G#4 | . C4+E4 C4+E4 | . A3+C4 ' +
      'B3+D4 | . E4+G4 E4+G4']], drums: ['k.......k...', '....s...s...', 'h.h.h.h.h.h.'] },
  end: { from: 'Auld Lang Syne, шотландская', bpm: 80, l: 4, tracks: [
    ['box', 0.12, 'F4:6 E4:2 F4 A4 | G4:6 F4:2 G4 A4 | F4:6 F4:2 A4 C5 | D5:12 D5 | C5:6 A4:2 A4 F4 | G4:6 F4:2 G4 A4 | F4:6 D4:2 D4 ' +
      'C4 | F4:12 C4'], ['pad', 0.06, 'F3+A3+C4:16 | C3+G3+A#3+E4:16 | F3+A3+C4:8 D3+A3+C4:8 | A#2+F3+A#3+D4:16 | F3+A3+C4:16 | ' +
      'C3+G3+A#3+E4:16 | D3+F3+A3:8 A#2+F3+D4:8 | F3+A3+C4:16'], ['bass', 0.12,
      'F2:16 | C2:16 | F2:8 D2:8 | A#1:16 | F2:16 | C2:16 | D2:8 A#1:8 | F2:16']], drums: ['b...b...b...b...'] },
};

const SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const hz = n => 440 * 2 ** ((SEMI[n[0]] + (n[1] === '#' ? 1 : 0) + (Number(n.at(-1)) + 1) * 12 - 69) / 12);
const INST = {
  box: (f, at, d, v, o) => { tone({ type: 'sine', f, len: 1.3, vol: v, at, fm: [3.5, 1.4], wet: 0.5 }, o); tone({ type: 'sine', f: f * 2,
    len: 0.5, vol: v * 0.25, at }, o); },
  pluck: (f, at, d, v, o) => tone({ type: 'triangle', f, len: Math.min(0.7, d + 0.25), vol: v, at, cut: 2600, cut2: 500, wet: 0.2 }, o),
  pizz: (f, at, d, v, o) => tone({ type: 'sawtooth', f, len: 0.24, vol: v, at, cut: 1500, cut2: 220, wet: 0.25 }, o),
  pad: (f, at, d, v, o) => { for (const c of [-7, 7]) tone({ type: 'sawtooth', f, len: d + 0.5, vol: v * 0.5, at, attack: Math.min(0.5,
    d * 0.3), hold: 0.7, detune: c, cut: 900, wet: 0.4 }, o); },
  bass: (f, at, d, v, o) => tone({ type: 'triangle', f, len: d * 0.95 + 0.05, vol: v, at, hold: 0.5, attack: 0.01 }, o),
  lead: (f, at, d, v, o) => tone({ type: 'square', f, len: d * 0.92, vol: v, at, hold: 0.6, cut: 3200, vibrato: d > 0.25, wet: 0.2 }, o),
  chip: (f, at, d, v, o) => tone({ type: 'square', f, len: d * 0.85, vol: v, at, hold: 0.5 }, o),
  str: (f, at, d, v, o) => { for (const c of [-9, 9]) tone({ type: 'sawtooth', f, len: d * 0.9, vol: v * 0.6, at, hold: 0.4, detune: c,
    cut: 2600, cut2: 900, wet: 0.25 }, o); },
  organ: (f, at, d, v, o) => { for (const [k, g] of [[1, 1], [2, 0.6], [3, 0.3], [4, 0.25]]) tone({ type: 'sine', f: f * k, len: d,
    vol: v * g, at, hold: 0.85, attack: 0.02, wet: 0.35 }, o); },
  flute: (f, at, d, v, o) => tone({ type: 'sine', f, len: d, vol: v, at, attack: 0.09, hold: 0.7, vibrato: true, wet: 0.5 }, o),
  cow: (f, at, d, v, o) => { tone({ type: 'square', f: f * 2, len: 0.2, vol: v, at, cut: 2400 }, o); tone({ type: 'square', f: f * 2.96,
    len: 0.14, vol: v * 0.6, at, cut: 2600 }, o); },
};
const DRUM = {
  k: (at, o) => tone({ type: 'sine', f: 130, f2: 42, len: 0.2, vol: 0.4, at }, o), s: (at, o) => { tone({ type: 'noise', f: 1900, f2: 900,
    len: 0.13, vol: 0.2, at, q: 0.6 }, o); tone({ type: 'triangle', f: 210, f2: 120, len: 0.09, vol: 0.12, at }, o); },
  h: (at, o) => tone({ type: 'noise', f: 8200, len: 0.035, vol: 0.06, at, filter: 'highpass' }, o), b: (at, o) => { tone({ type: 'noise',
    f: 6400, len: 0.08, vol: 0.045, at, q: 5 }, o); tone({ type: 'sine', f: 4200, len: 0.09, vol: 0.012, at }, o); },
  c: (at, o) => tone({ type: 'noise', f: 1300, len: 0.14, vol: 0.24, at, q: 1.1, wet: 0.2 }, o), t: (at, o) => tone({ type: 'square',
    f: 2300, f2: 1700, len: 0.016, vol: 0.03, at }, o),
};

const parsed = {};
function compile(id) {
  if (parsed[id]) return parsed[id];
  const s = SONGS[id];
  const tracks = s.tracks.map(([inst, vol, text]) => {
    let at = 0;
    const notes = [];
    for (const tok of text.split(/[\s|]+/).filter(Boolean)) {
      const [name, len] = tok.split(':'), n = Number(len) || s.l;
      if (name !== '.') notes.push({ at, n, f: name.split('+').map(hz) });
      at += n;
    }
    return { inst, vol, notes, size: at };
  });
  return (parsed[id] = { ...s, tracks });
}

export const music = { now: '', want: '', heat: 0, rage: 0, list: SONGS };
let step = 0, next = 0, gain = null, timer = 0;
export function play(id) {
  music.want = id;
  if (music.now === id || !audio.ctx) return;
  const ac = audio.ctx;
  if (gain) { const old = gain; old.gain.setTargetAtTime(0, ac.currentTime, 0.25); setTimeout(() => old.disconnect(), 1600); }
  music.now = id;
  music.heat = 0;
  if (!id) { gain = null; return; }
  compile(id);
  gain = ac.createGain();
  gain.gain.setValueAtTime(0.0001, ac.currentTime);
  gain.gain.linearRampToValueAtTime(1, ac.currentTime + 0.6);
  gain.connect(audio.music);
  step = 0;
  next = ac.currentTime + 0.12;
  timer ||= setInterval(pump, 60);
}
function pump() {
  const ac = audio.ctx;
  if (!ac || ac.state !== 'running' || !gain) return;
  const s = parsed[music.now], d = 60 / (s.bpm * (1 + music.heat * 0.7 + music.rage * 0.1)) / 4;
  if (next < ac.currentTime - 0.3) next = ac.currentTime + 0.05;
  while (next < ac.currentTime + 0.24) {
    for (const t of s.tracks) for (const n of t.notes) if (n.at === step % t.size) for (const f of n.f) INST[t.inst](f, next, n.n * d,
      t.vol, gain);
    for (const p of music.heat > 0.5 && s.heat ? s.heat : s.drums) DRUM[p[step % p.length]]?.(next, gain);
    if (music.rage > 0.35) war(s, step, next, d, music.rage);
    step++;
    next += d;
  }
}
/** War drums and a growl under any tune. The growl repeats the bass of the song an octave higher, so it is always in key. */
function war(s, n, at, d, k) {
  const bar = s.drums[0]?.length || 16, i = n % bar;
  if (i === 0 || i === bar / 2 || i === bar * 0.75) {
    tone({ type: 'sine', f: i ? 88 : 104, f2: 36, len: 0.36, vol: 0.5 * k, at }, gain);
    tone({ type: 'noise', f: 460, f2: 120, len: 0.2, vol: 0.2 * k, at, q: 0.7 }, gain);
  }
  for (const t of s.tracks) if (t.inst === 'bass') for (const q of t.notes) if (q.at === n % t.size) for (const f of q.f) tone({
    type: 'sawtooth', f: f * 2, len: Math.min(0.6, q.n * d * 0.9), vol: 0.06 * k, at, hold: 0.5, cut: 1100, cut2: 320 }, gain);
}
audio.reborn.push(() => { gain = null; music.now = ''; });
/** Sound becomes available only after a gesture: start what was asked for before it. */
export function wakeMusic() { if (music.want && music.now !== music.want) play(music.want); }
