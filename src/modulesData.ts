import { Module } from "./types";
import { module1Cards } from "./data/module1";
import { module2Cards } from "./data/module2";
import { module3Cards } from "./data/module3";
import { module4Cards } from "./data/module4";
import { module5Cards } from "./data/module5";
import { module6Cards } from "./data/module6";

export const modulesData: Module[] = [
  {
    id: 1,
    title: "Reglamento del Escalafón Nacional",
    description: "Decreto Supremo No. 04688 del 18 de julio de 1957. Registro, méritos, categorías y jerarquías docentes.",
    questions: module1Cards
  },
  {
    id: 2,
    title: "Reglamento de Faltas y Sanciones del Magisterio",
    description: "Resolución Suprema No. 212414 de 1993. Tipificación de faltas leves, graves y muy graves; tribunales y sanciones.",
    questions: module2Cards
  },
  {
    id: 3,
    title: "Protocolo de prevención, actuación y denuncia",
    description: "Resolución Ministerial No. 0864/2019 del 9 de agosto de 2019. Guía de actuación frente a la violencia en el ámbito educativo.",
    questions: module3Cards
  },
  {
    id: 4,
    title: "Guía para la identificación y denuncia de la violencia",
    description: "Lineamientos de prevención, detección temprana y valoración del riesgo de violencia intrafamiliar en estudiantes.",
    questions: module4Cards
  },
  {
    id: 5,
    title: "Ley General para Personas con Discapacidad (Ley No. 223)",
    description: "Ley del 2 de marzo de 2012. Derechos, deberes, inamovilidad laboral, accesibilidad y protección integral.",
    questions: module5Cards
  },
  {
    id: 6,
    title: "Reglamento para el Fortalecimiento de la Educación Inclusiva",
    description: "Modalidades directa e indirecta, maestros de apoyo técnico pedagógico y Diseño Plural para los Aprendizajes (DPA).",
    questions: module6Cards
  }
];
