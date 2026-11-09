CREATE DATABASE  IF NOT EXISTS `mooc`;
USE `mooc`;

--
-- Table structure for table `user`
--

DROP TABLE IF EXISTS `user`;
 SET character_set_client = utf8mb4 ;
CREATE TABLE `user` (
  `user_id` int(3) NOT NULL,
  `first_name` varchar(20) NOT NULL,
  `last_name` varchar(20) NOT NULL,
  `date_registered` DATE NOT NULL,
  PRIMARY KEY (`user_id`)
 ) ENGINE=InnoDB DEFAULT CHARSET=latin1;
 
 --
-- Dumping data for table `user`
--

LOCK TABLES `user` WRITE;
INSERT INTO `user` VALUES 
(001,'Jay','Aberin','2026-09-01'),
(002,'Eli','Baldado','2026-04-14'),
(003,'Abby','Macaraig','2026-10-21'),
(004,'Heather','Pornasdoro','2026-08-17');
UNLOCK TABLES;

--
-- Table structure for table `course`
--

DROP TABLE IF EXISTS `course`;
 SET character_set_client = utf8mb4 ;
CREATE TABLE `course` (
  `course_id` int(3) NOT NULL,
  `field_of_study` varchar(20) NOT NULL,
  `date_published` DATE NOT NULL,
  `date_last_updated` DATETIME NOT NULL,
  PRIMARY KEY (`course_id`)
 ) ENGINE=InnoDB DEFAULT CHARSET=latin1;
 
--
-- Dumping data for table `course`
--

LOCK TABLES `course` WRITE;
INSERT INTO `course` VALUES 
(001,'CCINFOM','2026-04-14','2026-09-01 23:09:00'),
(002,'ISFINMA','2025-03-27','2026-02-18 15:46:00');
UNLOCK TABLES;

--
-- Table structure for table `university`
--

DROP TABLE IF EXISTS `university`;
 SET character_set_client = utf8mb4 ;
CREATE TABLE `university` (
  `university_id` VARCHAR(6) NOT NULL,
  `university_name` varchar(50) NOT NULL,
  `municipality` varchar(20) NOT NULL,
  `region` varchar(20) NOT NULL,
  PRIMARY KEY (`university_id`)
 ) ENGINE=InnoDB DEFAULT CHARSET=latin1;
 
--
-- Dumping data for table `university`
--

LOCK TABLES `university` WRITE;
INSERT INTO `university` VALUES 
('DLSU','De Lasalle University','Manila','NCR'),
('ADMU','Ateneo De Manila University','Quezon','NCR');
UNLOCK TABLES;

--
-- Table structure for table `enrollment`
--

DROP TABLE IF EXISTS `enrollment`;
 SET character_set_client = utf8mb4 ;
CREATE TABLE `enrollment` (
  `enrollment_id` int(3) NOT NULL,
  `user_id` int(3) NOT NULL,
  `course_id` int(3) NOT NULL,
  `date_enrolled` DATE NOT NULL,
  `completion_status` ENUM('Completed','In Progress', 'Dropped'),
  `date_last_active` DATE NOT NULL,
  `date_complete` DATE,
  PRIMARY KEY (`enrollment_id`),
  FOREIGN KEY (`user_id`) REFERENCES `user` (`user_id`),
  FOREIGN KEY (`course_id`) REFERENCES `course` (`course_id`)
 ) ENGINE=InnoDB DEFAULT CHARSET=latin1;
 
--
-- Dumping data for table `enrollment`
--

LOCK TABLES `enrollment` WRITE;
INSERT INTO `enrollment` VALUES 
(001, 001, 001, '2026-08-15', 'In Progress', '2026-11-09', NULL),
(002, 002, 002, '2025-01-10', 'Completed', '2025-05-20', '2025-05-20');
UNLOCK TABLES;
