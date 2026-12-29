// ==========================================================================
// Atlas Design 1.35.0: all component scripting in one file, assembled from _core/src/*.js. Edit the sources, not this file.
// Load it in <head> without defer: part 1 applies the saved theme and brand and the page's density and font before
// the page paints (no flash); the rest waits for the DOM, then enhances every Atlas component.
// Only interactive components have a section here (75 of 122 components); the rest are CSS-only or native HTML.
// Public API: window.Atlas (init, prefs, theme, density, language, toast, announce, openDialog, ...).
//
// Contents
//     1. Pre-paint preferences (runs immediately; ES5 on purpose)
//     2. Helper: events
//     3. Helper: id
//     4. Helper: live-region
//     5. Helper: theme
//     6. Helper: position
//     7. Shared: helpers for Atlas.forms
//     8. Component: toggle-button (Atlas.forms)
//     9. Component: field (Atlas.forms)
//    10. Component: password-field (Atlas.forms)
//    11. Component: textarea (Atlas.forms)
//    12. Component: search-field (Atlas.forms)
//    13. Component: number-field (Atlas.forms)
//    14. Component: checkbox (Atlas.forms)
//    15. Component: slider (Atlas.forms)
//    16. Component: listbox (Atlas.forms)
//    17. Component: file-upload (Atlas.forms)
//    18. Component: pin-input (Atlas.forms)
//    19. Component: error-summary (Atlas.forms)
//    20. Component: combobox (Atlas.forms)
//    21. Component: date-picker (Atlas.forms)
//    22. Namespace: Atlas.forms (registers its components)
//    23. Shared: helpers for Atlas.overlays
//    24. Component: dialog (Atlas.overlays)
//    25. Component: alert-dialog (Atlas.overlays)
//    26. Component: popover (Atlas.overlays)
//    27. Component: drawer (Atlas.overlays)
//    28. Component: tooltip (Atlas.overlays)
//    29. Component: toggletip (Atlas.overlays)
//    30. Component: menu (Atlas.overlays)
//    31. Component: toast (Atlas.overlays)
//    32. Component: alert (Atlas.overlays)
//    33. Component: banner (Atlas.overlays)
//    34. Component: tabs (Atlas.overlays)
//    35. Component: accordion (Atlas.overlays)
//    36. Component: disclosure (Atlas.overlays)
//    37. Component: pagination (Atlas.overlays)
//    38. Component: navbar (Atlas.overlays)
//    39. Component: sidenav (Atlas.overlays)
//    40. Component: toolbar (Atlas.overlays)
//    41. Component: tree-view (Atlas.overlays)
//    42. Namespace: Atlas.overlays (registers its components)
//    43. Shared: helpers for Atlas.data
//    44. Component: table (Atlas.data)
//    45. Component: tag (Atlas.data)
//    46. Component: carousel (Atlas.data)
//    47. Component: code-block (Atlas.data)
//    48. Component: data-grid (Atlas.data)
//    49. Namespace: Atlas.data (registers its components)
//    50. Shared: calendar engine for Atlas.extended
//    51. Component: calendar (Atlas.extended)
//    52. Component: date-range (Atlas.extended)
//    53. Component: time-picker (Atlas.extended)
//    54. Component: tag-input (Atlas.extended)
//    55. Component: rating (Atlas.extended)
//    56. Component: split-button (Atlas.extended)
//    57. Component: avatar-group (Atlas.extended)
//    58. Component: meter (Atlas.extended)
//    59. Component: progress-circle (Atlas.extended)
//    60. Component: kbd (Atlas.extended)
//    61. Component: fab (Atlas.extended)
//    62. Component: bottom-navigation (Atlas.extended)
//    63. Component: menubar (Atlas.extended)
//    64. Component: hover-card (Atlas.extended)
//    65. Component: command-palette (Atlas.extended)
//    66. Component: toc (Atlas.extended)
//    67. Component: navigation-rail (Atlas.extended)
//    68. Component: context-menu (Atlas.extended)
//    69. Component: sparkline (Atlas.extended)
//    70. Component: filter-bar (Atlas.extended)
//    71. Component: split-pane (Atlas.extended)
//    72. Component: transfer-list (Atlas.extended)
//    73. Component: inline-edit (Atlas.extended)
//    74. Component: copy-button (Atlas.extended)
//    75. Component: bottom-sheet (Atlas.extended)
//    76. Component: range-slider (Atlas.extended)
//    77. Component: color-picker (Atlas.extended)
//    78. Component: masked-input (Atlas.extended)
//    79. Component: lightbox (Atlas.extended)
//    80. Component: tour (Atlas.extended)
//    81. Namespace: Atlas.extended (registers its components)
//    82. Entry
// ==========================================================================

