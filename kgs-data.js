(function (global) {
  'use strict';

  var KEYS = {
    userName: 'kgs_atlas_user_name',
    enrolled: 'kgs_atlas_enrolled_v1',
    lectureProgress: 'kgs_atlas_lecture_progress_v1',
    watched: 'kgs_atlas_watched_v1',
    pdfOpens: 'kgs_atlas_pdf_opens_v1',
    details: 'kgs_atlas_course_details_v1'
  };

  function readJson(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      if (!raw) return fallback;
      var parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? parsed : fallback;
    } catch (err) {
      return fallback;
    }
  }

  function writeJson(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (err) {}
  }

  function clean(value) {
    return String(value == null ? '' : value).trim();
  }

  function recordVideoWatched(meta) {
    if (!meta) return;
    var id = clean(meta.id || meta.videoId);
    if (!id) return;

    var map = readJson(KEYS.watched, {});
    var prev = map[id] || {};

    map[id] = {
      id: id,
      title: clean(meta.title) || clean(prev.title) || 'Class Video',
      courseId: clean(meta.courseId) || clean(prev.courseId),
      lessonId: clean(meta.lessonId) || clean(prev.lessonId),
      watchedAt: new Date().toISOString(),
      playCount: (Number(prev.playCount) || 0) + 1
    };

    writeJson(KEYS.watched, map);
  }

  function recordPdfOpen(meta) {
    if (!meta) return;
    var url = clean(meta.url);
    if (!url) return;

    var map = readJson(KEYS.pdfOpens, {});
    var prev = map[url] || {};

    map[url] = {
      url: url,
      title: clean(meta.title) || clean(prev.title) || 'PDF Notes',
      openedAt: new Date().toISOString(),
      openCount: (Number(prev.openCount) || 0) + 1
    };

    writeJson(KEYS.pdfOpens, map);
  }

  function getEnrolledCourses() {
    var map = readJson(KEYS.enrolled, {});
    return Object.keys(map).map(function (key) {
      return map[key];
    }).filter(Boolean);
  }

  function getWatchedVideos() {
    var map = readJson(KEYS.watched, {});
    return Object.keys(map).map(function (key) {
      return map[key];
    }).filter(Boolean);
  }

  function getPdfOpens() {
    var map = readJson(KEYS.pdfOpens, {});
    return Object.keys(map).map(function (key) {
      return map[key];
    }).filter(Boolean);
  }

  function getLectureProgressMap() {
    return readJson(KEYS.lectureProgress, {});
  }

  function getCompletedLectureIds(courseId) {
    var map = getLectureProgressMap();
    var list = Array.isArray(map[String(courseId)]) ? map[String(courseId)] : [];
    return list.map(Number).filter(function (id) {
      return !isNaN(id);
    });
  }

  function getCompletedLectureCount() {
    var map = getLectureProgressMap();
    var seen = {};

    Object.keys(map).forEach(function (courseId) {
      var list = Array.isArray(map[courseId]) ? map[courseId] : [];
      list.forEach(function (id) {
        if (id !== null && id !== undefined && String(id) !== '') {
          seen[String(id)] = true;
        }
      });
    });

    return Object.keys(seen).length;
  }

  function getCourseDetailsCache() {
    return readJson(KEYS.details, {});
  }

  function computeCourseProgress(course, detailsCache) {
    if (!course) return 0;

    var completed = {};
    var fromCourse = Array.isArray(course.completedLectureIds) ? course.completedLectureIds : [];
    fromCourse.forEach(function (id) {
      completed[String(id)] = true;
    });
    getCompletedLectureIds(course.id).forEach(function (id) {
      completed[String(id)] = true;
    });

    var cache = detailsCache || getCourseDetailsCache();
    var entry = course.slug ? cache[course.slug] : null;
    if (!entry) return 0;

    var classrooms = Array.isArray(entry.classrooms) ? entry.classrooms : [];
    var totalVideos = classrooms.reduce(function (sum, item) {
      return sum + (Number(item.video) || 0);
    }, 0);
    var completedCount = Object.keys(completed).length;

    if (totalVideos > 0) {
      if (completedCount === 0) return 0;
      return Math.min(100, Math.max(1, Math.round((completedCount / totalVideos) * 100)));
    }

    if (classrooms.length > 0) {
      var classroomIds = {};
      classrooms.forEach(function (item) {
        classroomIds[String(item.id)] = true;
      });
      var completedIds = Array.isArray(course.completedIds) ? course.completedIds : [];
      var done = completedIds.filter(function (id) {
        return classroomIds[String(id)];
      }).length;
      return Math.round((done / classrooms.length) * 100);
    }

    if (course.start_at && course.end_at) {
      var startMs = new Date(course.start_at).getTime();
      var endMs = new Date(course.end_at).getTime();
      var nowMs = Date.now();

      if (!isNaN(startMs) && !isNaN(endMs) && endMs > startMs) {
        if (nowMs <= startMs) return 0;
        if (nowMs >= endMs) return 100;
        return Math.round(((nowMs - startMs) / (endMs - startMs)) * 100);
      }
    }

    return 0;
  }

  function getStats() {
    var enrolled = getEnrolledCourses();
    var watched = getWatchedVideos();
    var pdfs = getPdfOpens();
    var progressMap = getLectureProgressMap();

    var watchedIds = {};
    watched.forEach(function (item) {
      if (item && item.id) watchedIds[String(item.id)] = true;
    });

    var completedIds = {};
    Object.keys(progressMap).forEach(function (courseId) {
      var list = Array.isArray(progressMap[courseId]) ? progressMap[courseId] : [];
      list.forEach(function (id) {
        if (id !== null && id !== undefined && String(id) !== '') {
          completedIds[String(id)] = true;
          watchedIds[String(id)] = true;
        }
      });
    });

    return {
      enrolledCourses: enrolled.length,
      videosWatched: Object.keys(watchedIds).length,
      pdfsOpened: pdfs.length,
      totalPdfOpens: pdfs.reduce(function (sum, item) {
        return sum + (Number(item.openCount) || 1);
      }, 0),
      lecturesCompleted: Object.keys(completedIds).length
    };
  }

  function requireLogin() {
    try {
      var name = localStorage.getItem(KEYS.userName);
      if (!name || !name.trim()) {
        window.location.replace('index.html');
        return false;
      }
      return true;
    } catch (err) {
      window.location.replace('index.html');
      return false;
    }
  }

  global.KGS = {
    KEYS: KEYS,
    readJson: readJson,
    writeJson: writeJson,
    recordVideoWatched: recordVideoWatched,
    recordPdfOpen: recordPdfOpen,
    getEnrolledCourses: getEnrolledCourses,
    getWatchedVideos: getWatchedVideos,
    getPdfOpens: getPdfOpens,
    getLectureProgressMap: getLectureProgressMap,
    getCompletedLectureIds: getCompletedLectureIds,
    getCompletedLectureCount: getCompletedLectureCount,
    getCourseDetailsCache: getCourseDetailsCache,
    computeCourseProgress: computeCourseProgress,
    getStats: getStats,
    requireLogin: requireLogin
  };
})(window);
