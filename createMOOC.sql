CREATE DATABASE  IF NOT EXISTS `mooc`;
USE `mooc`;

-- dropping child tables to prevent foreign key constraint error on re-run
DROP TABLE IF EXISTS `enrollment`;
DROP TABLE IF EXISTS `course`;
DROP TABLE IF EXISTS `university`;
DROP TABLE IF EXISTS `user`;

SET character_set_client = utf8mb4 ;

--
-- Table structure for table `user`
--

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
-- Table structure for table `university`
--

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
-- Table structure for table `course`
--

CREATE TABLE `course` (
  `course_id` INT NOT NULL AUTO_INCREMENT,
  `university_id` VARCHAR(6) NOT NULL,
  `course_title` varchar(100) NOT NULL,
  `field_of_study` varchar(50) NOT NULL,
  `date_published` DATE NOT NULL,
  `date_last_updated` DATETIME NOT NULL,
  PRIMARY KEY (`course_id`),
  FOREIGN KEY (`university_id`) REFERENCES `university` (`university_id`)
 ) ENGINE=InnoDB DEFAULT CHARSET=latin1;
 
--
-- Dumping data for table `course`
--

LOCK TABLES `course` WRITE;
INSERT INTO `course` VALUES 
(001, 'DLSU', 'Information Management','Computer Science','2026-04-14','2026-09-01 23:09:00'),
(002,'ADMU', 'Financial Accounting','Accounting','2025-03-27','2026-02-18 15:46:00');
UNLOCK TABLES;

--
-- Table structure for table `enrollment`
--

CREATE TABLE `enrollment` (
  `enrollment_id` int(3) NOT NULL AUTO_INCREMENT,
  `user_id` int(3) NOT NULL,
  `course_id` INT NOT NULL,
  `date_enrolled` DATE NOT NULL,
  `completion_status` ENUM('Completed','In Progress', 'Dropped'),
  `date_last_active` DATE NOT NULL,
  `date_complete` DATE,
  PRIMARY KEY (`enrollment_id`),
  FOREIGN KEY (`user_id`) REFERENCES `user` (`user_id`),
  FOREIGN KEY (`course_id`) REFERENCES `course` (`course_id`) ON DELETE CASCADE
 ) ENGINE=InnoDB DEFAULT CHARSET=latin1;
 
--
-- Dumping data for table `enrollment`
--

LOCK TABLES `enrollment` WRITE;
INSERT INTO `enrollment` VALUES 
(001, 001, 001, '2026-08-15', 'In Progress', '2026-11-09', NULL),
(002, 002, 002, '2025-01-10', 'Completed', '2025-05-20', '2025-05-20');
UNLOCK TABLES;