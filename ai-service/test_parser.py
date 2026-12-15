import unittest
from services.parser_service import detect, extract
from fastapi import HTTPException


class ParserTests(unittest.TestCase):
    def test_boundaries(self):
        self.assertEqual(detect("JavaScript"), ["JavaScript"])
        self.assertIn("C++", detect("C++ / Python"))
        self.assertIn("Node.js", detect("MERN stack"))

    def test_fake_pdf(self):
        with self.assertRaises(HTTPException):
            extract(b"not a PDF")
